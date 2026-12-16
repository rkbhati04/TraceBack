-- Spring Boot authenticates custom numeric user IDs; this is NOT Supabase Auth.
-- Roll out database first, then deploy the backend using SET LOCAL ROLE.
-- Existing postgres login/authentication flows retain their privileges.
SET LOCAL lock_timeout = '5s';

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'traceback_app') THEN
    CREATE ROLE traceback_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
  ELSIF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'traceback_app'
                AND (rolsuper OR rolbypassrls OR rolcanlogin)) THEN
    RAISE EXCEPTION 'Existing traceback_app role has unsafe privileges';
  END IF;
END $$;
GRANT traceback_app TO postgres;
CREATE SCHEMA IF NOT EXISTS traceback_private AUTHORIZATION postgres;
REVOKE ALL ON SCHEMA traceback_private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA traceback_private, public TO traceback_app;

CREATE OR REPLACE FUNCTION traceback_private.actor_id() RETURNS bigint
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT nullif(current_setting('traceback.user_id', true), '')::bigint
$$;
CREATE OR REPLACE FUNCTION traceback_private.is_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT coalesce(nullif(current_setting('traceback.is_admin', true), '')::boolean, false)
$$;
REVOKE ALL ON FUNCTION traceback_private.actor_id(), traceback_private.is_admin() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION traceback_private.actor_id(), traceback_private.is_admin() TO traceback_app;

-- Intentional owner-executed, private-schema projection. Only these two already
-- public fields may cross the users RLS boundary; no email/password/phone/role.
CREATE OR REPLACE VIEW traceback_private.public_reporters
WITH (security_barrier = true, security_invoker = false) AS
  SELECT id, username FROM public.users;
REVOKE ALL ON traceback_private.public_reporters FROM PUBLIC, anon, authenticated;
GRANT SELECT ON traceback_private.public_reporters TO traceback_app;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- The browser uses Spring Boot JWTs, not a Supabase Auth session. Do not expose
-- these tables through anon/authenticated policies or grant them TRUNCATE.
REVOKE ALL ON public.users, public.items, public.claims, public.password_reset_tokens FROM anon, authenticated;
GRANT SELECT, DELETE ON public.users TO traceback_app;
GRANT UPDATE (email, phone_number) ON public.users TO traceback_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.items, public.claims TO traceback_app;
REVOKE ALL ON public.password_reset_tokens FROM traceback_app;
-- Hibernate uses identity sequences for new items and claims.
DO $$
DECLARE seq text;
BEGIN
  FOREACH seq IN ARRAY ARRAY[pg_get_serial_sequence('public.items','id'), pg_get_serial_sequence('public.claims','id')]
  LOOP
    IF seq IS NOT NULL THEN
      EXECUTE format('GRANT USAGE, SELECT ON SEQUENCE %s TO traceback_app', seq);
    END IF;
  END LOOP;
END $$;

CREATE POLICY traceback_users_read ON public.users FOR SELECT TO traceback_app
USING (id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));
CREATE POLICY traceback_users_update ON public.users FOR UPDATE TO traceback_app
USING (id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()))
WITH CHECK (id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));
CREATE POLICY traceback_users_delete ON public.users FOR DELETE TO traceback_app
USING (id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));

-- Lost/found listings are intentionally public in the existing REST API.
CREATE POLICY traceback_items_read ON public.items FOR SELECT TO traceback_app USING (true);
CREATE POLICY traceback_items_insert ON public.items FOR INSERT TO traceback_app
WITH CHECK (reporter_id = (SELECT traceback_private.actor_id()) AND status = 'ACTIVE');
CREATE POLICY traceback_items_update ON public.items FOR UPDATE TO traceback_app
USING (reporter_id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()))
WITH CHECK (reporter_id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));
CREATE POLICY traceback_items_delete ON public.items FOR DELETE TO traceback_app
USING (reporter_id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));

CREATE POLICY traceback_claims_read ON public.claims FOR SELECT TO traceback_app
USING (claimer_id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));
CREATE POLICY traceback_claims_insert ON public.claims FOR INSERT TO traceback_app
WITH CHECK (claimer_id = (SELECT traceback_private.actor_id()) AND status = 'PENDING'
  AND EXISTS (SELECT 1 FROM public.items i WHERE i.id = claims.item_id
    AND i.type = 'FOUND' AND i.status = 'ACTIVE'
    AND i.reporter_id <> (SELECT traceback_private.actor_id())));
CREATE POLICY traceback_claims_update ON public.claims FOR UPDATE TO traceback_app
USING ((SELECT traceback_private.is_admin())) WITH CHECK ((SELECT traceback_private.is_admin()));
CREATE POLICY traceback_claims_delete ON public.claims FOR DELETE TO traceback_app
USING (claimer_id = (SELECT traceback_private.actor_id()) OR (SELECT traceback_private.is_admin()));
CREATE POLICY traceback_reset_tokens_server_only ON public.password_reset_tokens
AS RESTRICTIVE FOR ALL TO traceback_app, anon, authenticated USING (false) WITH CHECK (false);

CREATE INDEX IF NOT EXISTS traceback_items_reporter_idx ON public.items(reporter_id);
CREATE INDEX IF NOT EXISTS traceback_claims_claimer_idx ON public.claims(claimer_id);
CREATE INDEX IF NOT EXISTS traceback_claims_item_idx ON public.claims(item_id);

-- Preserve item deletion without reading another user's private claims. PostgreSQL
-- performs FK cascading internally; Hibernate no longer loads/deletes each claim.
DO $$
DECLARE fk record;
BEGIN
  FOR fk IN SELECT c.conname FROM pg_constraint c
    WHERE c.conrelid = 'public.claims'::regclass AND c.contype = 'f'
      AND c.confrelid = 'public.items'::regclass
      AND c.conkey = ARRAY[(SELECT attnum FROM pg_attribute
         WHERE attrelid = 'public.claims'::regclass AND attname = 'item_id')]::smallint[]
  LOOP
    EXECUTE format('ALTER TABLE public.claims DROP CONSTRAINT %I', fk.conname);
    EXECUTE format('ALTER TABLE public.claims ADD CONSTRAINT %I FOREIGN KEY (item_id) REFERENCES public.items(id) ON DELETE CASCADE', fk.conname);
  END LOOP;
END $$;
