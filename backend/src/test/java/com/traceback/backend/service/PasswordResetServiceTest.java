package com.traceback.backend.service;

import com.traceback.backend.model.PasswordResetToken;
import com.traceback.backend.model.User;
import com.traceback.backend.repository.PasswordResetTokenRepository;
import com.traceback.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PasswordResetServiceTest {

    private UserRepository users;
    private PasswordResetTokenRepository tokens;
    private MailService mail;
    private PasswordEncoder encoder;
    private PasswordResetService service;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        tokens = mock(PasswordResetTokenRepository.class);
        mail = mock(MailService.class);
        encoder = new BCryptPasswordEncoder();
        service = new PasswordResetService(users, tokens, encoder, mail);
        ReflectionTestUtils.setField(service, "frontendUrl", "https://example.test/");
        ReflectionTestUtils.setField(service, "tokenMinutes", 30L);
    }

    @Test
    void issuesASingleUseLinkAndChangesThePassword() {
        User user = User.builder()
            .id(1L)
            .username("sam")
            .email("sam@example.com")
            .password("old-password")
            .build();
        when(users.findByEmail("sam@example.com")).thenReturn(Optional.of(user));

        service.requestReset("  Sam@Example.com  ");

        ArgumentCaptor<PasswordResetToken> tokenCaptor =
            ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokens).save(tokenCaptor.capture());

        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(mail).sendPasswordReset(
            eq("sam@example.com"), eq("sam"), linkCaptor.capture(), eq(30L));

        String link = linkCaptor.getValue();
        assertTrue(link.startsWith("https://example.test/reset-password?token="));
        String rawToken = link.substring(link.indexOf("token=") + "token=".length());
        assertFalse(rawToken.isBlank());

        PasswordResetToken stored = tokenCaptor.getValue();
        assertFalse(stored.isUsed());
        assertTrue(stored.getExpiresAt().isAfter(Instant.now()));

        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(stored));

        service.resetPassword(rawToken, "new-password-123");

        verify(users).save(user);
        assertTrue(encoder.matches("new-password-123", user.getPassword()));
        verify(tokens).delete(stored);
    }

    @Test
    void doesNothingForAnUnknownEmail() {
        when(users.findByEmail("nobody@example.com")).thenReturn(Optional.empty());

        service.requestReset("nobody@example.com");

        verify(tokens, never()).save(any());
        verify(mail, never()).sendPasswordReset(any(), any(), any(), anyLong());
    }

    @Test
    void rejectsAnExpiredTokenWithoutTouchingThePassword() {
        User user = User.builder()
            .id(1L)
            .username("sam")
            .email("sam@example.com")
            .password("old-password")
            .build();
        PasswordResetToken expired = PasswordResetToken.builder()
            .user(user)
            .tokenHash("stored-hash")
            .expiresAt(Instant.now().minusSeconds(60))
            .used(false)
            .build();
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(expired));

        IllegalArgumentException error = assertThrows(
            IllegalArgumentException.class,
            () -> service.resetPassword("whatever", "new-password-123")
        );

        assertTrue(error.getMessage().toLowerCase().contains("expired"));
        verify(tokens).delete(expired);
        verify(users, never()).save(any());
        assertEquals("old-password", user.getPassword());
    }
}
