package com.traceback.backend.service;

import com.traceback.backend.model.PasswordResetToken;
import com.traceback.backend.model.User;
import com.traceback.backend.repository.PasswordResetTokenRepository;
import com.traceback.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Issues and redeems single-use password reset tokens.
 *
 * The raw token only ever exists in the email link; the database stores its
 * SHA-256 hash. Tokens expire after a short window and are deleted on use.
 */
@Service
public class PasswordResetService {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int TOKEN_BYTES = 32;

    private final UserRepository users;
    private final PasswordResetTokenRepository tokens;
    private final PasswordEncoder passwordEncoder;
    private final MailService mailService;

    @Value("${frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @Value("${app.password-reset.token-minutes:30}")
    private long tokenMinutes;

    public PasswordResetService(
            UserRepository users,
            PasswordResetTokenRepository tokens,
            PasswordEncoder passwordEncoder,
            MailService mailService) {
        this.users = users;
        this.tokens = tokens;
        this.passwordEncoder = passwordEncoder;
        this.mailService = mailService;
    }

    /**
     * Always completes quietly, whether or not the address exists, so the
     * endpoint cannot be used to discover registered emails.
     */
    @Transactional
    public void requestReset(String rawEmail) {
        String email = rawEmail.trim().toLowerCase();
        users.findByEmail(email).ifPresent(this::createAndSend);
    }

    private void createAndSend(User user) {
        // Only the newest link should work.
        tokens.deleteByUser(user);

        byte[] bytes = new byte[TOKEN_BYTES];
        RANDOM.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        PasswordResetToken token = PasswordResetToken.builder()
            .tokenHash(hash(rawToken))
            .user(user)
            .expiresAt(Instant.now().plus(tokenMinutes, ChronoUnit.MINUTES))
            .used(false)
            .build();
        tokens.save(token);

        String link = stripTrailingSlash(frontendUrl) + "/reset-password?token=" + rawToken;
        mailService.sendPasswordReset(user.getEmail(), user.getUsername(), link, tokenMinutes);
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        PasswordResetToken token = tokens.findByTokenHash(hash(rawToken))
            .orElseThrow(() -> new IllegalArgumentException(
                "This reset link is invalid or has expired. Please request a new one."));

        if (token.isUsed() || token.getExpiresAt().isBefore(Instant.now())) {
            tokens.delete(token);
            throw new IllegalArgumentException(
                "This reset link is invalid or has expired. Please request a new one.");
        }

        User user = token.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        users.save(user);

        // Single use: drop the token once the password has changed.
        tokens.delete(token);
    }

    private static String hash(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is unavailable", ex);
        }
    }

    private static String stripTrailingSlash(String value) {
        return value.endsWith("/") ? value.substring(0, value.length() - 1) : value;
    }
}
