package com.traceback.backend.security;

import jakarta.persistence.EntityManager;
import jakarta.persistence.Query;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.util.ReflectionTestUtils;
import java.util.Collections;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class RlsContextTest {
    @AfterEach void clear() { SecurityContextHolder.clearContext(); }

    @Test void resolvesIdentityFromDatabaseAndUsesTransactionLocalParameters() {
        EntityManager em = mock(EntityManager.class);
        Query identity = mock(Query.class), settings = mock(Query.class), role = mock(Query.class);
        when(em.createNativeQuery("select id, role from public.users where username = :username")).thenReturn(identity);
        when(identity.setParameter("username", "alice")).thenReturn(identity);
        when(identity.getResultList()).thenReturn(Collections.singletonList(new Object[]{42L, "ROLE_USER"}));
        when(em.createNativeQuery(startsWith("select set_config"))).thenReturn(settings);
        when(settings.setParameter(anyString(), any())).thenReturn(settings);
        when(em.createNativeQuery("set local role traceback_app")).thenReturn(role);
        // Even a forged authority in memory cannot set the admin DB flag.
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("alice", null,
                java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_ADMIN"))));
        RlsContext context = new RlsContext();
        ReflectionTestUtils.setField(context, "entityManager", em);
        context.initialize();
        verify(settings).setParameter("userId", "42");
        verify(settings).setParameter("admin", "false");
        verify(role).executeUpdate();
    }

    @Test void missingAuthenticatedAccountFailsBeforeChangingRole() {
        EntityManager em = mock(EntityManager.class);
        Query identity = mock(Query.class);
        when(em.createNativeQuery(anyString())).thenReturn(identity);
        when(identity.setParameter(anyString(), any())).thenReturn(identity);
        when(identity.getResultList()).thenReturn(Collections.emptyList());
        SecurityContextHolder.getContext().setAuthentication(
            new UsernamePasswordAuthenticationToken("deleted-user", null, Collections.emptyList()));
        RlsContext context = new RlsContext();
        ReflectionTestUtils.setField(context, "entityManager", em);
        assertThrows(AccessDeniedException.class, context::initialize);
        verify(em, never()).createNativeQuery("set local role traceback_app");
    }
}
