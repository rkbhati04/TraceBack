package com.traceback.backend.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

/**
 * A single-use password reset token.
 *
 * Only the SHA-256 hash of the raw token is stored, so a database leak does
 * not hand out working reset links. A user has at most one active token:
 * requesting another reset replaces the previous one.
 */
@Entity
@Table(
    name = "password_reset_tokens",
    indexes = @Index(name = "idx_reset_token_hash", columnList = "token_hash", unique = true)
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PasswordResetToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token_hash", nullable = false, unique = true, length = 64)
    private String tokenHash;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    private boolean used;
}
