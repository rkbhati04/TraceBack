package com.traceback.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.traceback.backend.model.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long> {
    @Query(value = "select username from traceback_private.public_reporters where id = :id", nativeQuery = true)
    Optional<String> findPublicUsernameById(@Param("id") Long id);

    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
}
