package com.traceback.backend.security;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class RlsContext {
    @PersistenceContext
    private EntityManager entityManager;

    public void initialize() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String userId = "";
        boolean admin = false;
        if (authentication != null && authentication.isAuthenticated()
                && !(authentication instanceof AnonymousAuthenticationToken)) {
            // Resolve identity and privileges from the DB, never a request/header/user-id.
            List<?> rows = entityManager.createNativeQuery(
                    "select id, role from public.users where username = :username")
                    .setParameter("username", authentication.getName()).getResultList();
            if (rows.size() != 1) {
                throw new AccessDeniedException("Authenticated account is unavailable");
            }
            Object[] row = (Object[]) rows.get(0);
            userId = ((Number) row[0]).toString();
            admin = "ROLE_ADMIN".equals(row[1]);
        }
        entityManager.createNativeQuery(
                "select set_config('traceback.user_id', :userId, true), "
                + "set_config('traceback.is_admin', :admin, true)")
                .setParameter("userId", userId)
                .setParameter("admin", Boolean.toString(admin)).getSingleResult();
        // LOCAL lasts through Hibernate's commit-time flush, then PostgreSQL resets
        // both the role and identity automatically on commit OR rollback.
        entityManager.createNativeQuery("set local role traceback_app").executeUpdate();
    }
}
