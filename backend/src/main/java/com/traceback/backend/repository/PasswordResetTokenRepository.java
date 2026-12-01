package com.traceback.backend.repository;

import com.traceback.backend.model.PasswordResetToken;
import com.traceback.backend.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {
    Optional<PasswordResetToken> findByTokenHash(String tokenHash);

    /**
     * Bulk delete, executed immediately, so a new token can be inserted for
     * the same user in the same transaction without hitting the unique index.
     */
    @Modifying
    @Query("delete from PasswordResetToken t where t.user = :user")
    void deleteByUser(@Param("user") User user);
}
