# Row-level security with the Spring Boot backend

TraceBack authenticates its own numeric `public.users.id` accounts using Spring
Security and signed application JWTs. It does not use Supabase Auth identities.
Do not use `auth.uid()` against these bigint foreign keys, or allow clients to
choose an actor ID through a header, DTO, or Supabase user metadata.

## Deployment order

1. Apply the versioned `supabase/migrations/*_spring_backend_ownership_rls.sql`
   migration to the existing schema. The hosted migration has been applied; its
   version is `20261216131616`.
2. Deploy the updated backend from this change. Keep the existing server-side
   `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, and `JWT_SECRET`. The connection login
   must be `postgres` (including the Supabase pooler form `postgres.<project-ref>`),
   or another trusted server login explicitly authorized to `SET ROLE traceback_app`.
3. Check public listing reads, login and `/auth/me`, owner item updates/deletes,
   claim submission, and admin approval after the deployment.

The database migration alone does not retrofit row isolation into an old backend
that continues querying as privileged `postgres`. The backend update is required.
No change to the frontend authentication format is required. Do not change the
JDBC login to `traceback_app`: it is intentionally a NOLOGIN role.

## How identity reaches PostgreSQL

`@RlsProtected` services run inside a `TransactionTemplate` transaction. The
`RlsContext` resolves the authenticated username's ID and admin role from the
database, then sets `traceback.user_id` and `traceback.is_admin` with
`set_config(..., true)` and executes `SET LOCAL ROLE traceback_app`.

The restricted role is neither a table owner nor a BYPASSRLS role. Hibernate's
flush and the commit execute while that role is active. PostgreSQL resets the
role and both identity settings at commit or rollback, including error paths.
Nested service calls reuse the same transaction and cannot overwrite its actor.
There is no fallback to privileged querying if role initialization fails.

Registration, credential loading/verification, and password-reset processing are
trusted server-only operations and retain the existing privileged connection.
These flows need to locate accounts before a user is signed in. Database and JWT
credentials must remain server-side. RLS does not defend against a compromised
privileged backend or stolen database credentials.

## Access rules

| Resource | Ordinary user | Admin | Anonymous browser / Supabase Data API |
| --- | --- | --- | --- |
| Private users table | Read own row; update own email/phone; delete own row through server service | Read profiles; same allowed profile columns | No direct table access |
| Lost/found items | Read public directory; create own ACTIVE listing; update/delete own items | Read public directory; update/delete any listing | Existing public Spring Boot GET listings only; no direct table access |
| Claims / proof of ownership | Read own claims; create own PENDING claim on another user's ACTIVE FOUND item; delete own claim | Read claims; approve/reject; delete claims | No access |
| Password reset tokens | No access through restricted role | No access through restricted role | No access |

Public item DTOs continue to contain only reporter ID and username. A narrowly
projected `traceback_private.public_reporters` view reads those two public fields
as its trusted owner. This deliberate projection is in an unexposed schema,
uses a security barrier, and is accessible to the restricted backend role, with browser roles denied; it does not
expose email, phone, password hashes, or roles. Full user entities are not loaded
when rendering somebody else's public listing.

Foreign-key cascading deletes claims when an owner deletes their item, without
letting that owner read another user's private proof. The ORM mapping uses the
same ON DELETE CASCADE behavior. Indexes cover reporter and claim foreign keys.
Storage bucket policies are outside this database change and are unchanged.

## Verification

The test suite includes a real PostgreSQL/Spring Security/JPA integration test,
not an H2 approximation. It refuses to run unless `TRACEBACK_TEST_DB_URL` points
at `127.0.0.1:55432`. Use a DISPOSABLE local PostgreSQL database: these tests
create the schema and truncate their fixture tables. Never point tests at a
hosted or shared database.

From `backend`, set `TRACEBACK_TEST_DB_URL` and `DB_URL` to
`jdbc:postgresql://127.0.0.1:55432/postgres`, `DB_USERNAME=postgres`, an appropriate
local `DB_PASSWORD`, and a disposable base64-encoded JWT signing key of at least
32 bytes in `JWT_SECRET`; then run `./mvnw test` (`.\mvnw.cmd test` on Windows).
The isolated test server must permit the local test connection without a
password, as configured in the integration test properties.

The checks cover cross-user reads/writes, forged ownership, role escalation,
reset-token denial, commit/rollback cleanup, public DTO privacy, ownership HTTP
403s, admin approval, cascading deletion, and registration/login/password reset.
Fast unit checks without a database:
`./mvnw -Dtest=RlsContextTest,PasswordResetServiceTest test`.

Live verification used read-only role/identity simulations and checked that the
application row counts did not change. The four tables have 12 policies in total.
The pre-existing advisor warnings for `public.rls_auto_enable()` remain outside
this change; this existing function returns `event_trigger` and is not part of
the runtime identity mechanism.

## Rollback and future changes

Deploying the previous backend restores its prior privileged querying behavior;
the migration deliberately preserves that login's access. This is a compatibility
rollback, not continued ownership enforcement. Keep direct browser grants revoked.
Do not enable FORCE RLS or revoke the trusted login's auth/reset access without
first replacing the privileged authentication flows and testing them separately.
New data-access services should be annotated `@RlsProtected`; privileged exceptions
must stay limited to trusted authentication and reset operations.
