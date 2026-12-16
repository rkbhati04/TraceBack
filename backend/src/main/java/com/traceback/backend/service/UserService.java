package com.traceback.backend.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.traceback.backend.security.RlsProtected;
import org.springframework.transaction.annotation.Transactional;

import com.traceback.backend.dto.RegisterRequest;
import com.traceback.backend.exception.DuplicateResourceException;
import com.traceback.backend.exception.ResourceNotFoundException;
import com.traceback.backend.model.User;
import com.traceback.backend.model.UserRole;
import com.traceback.backend.repository.UserRepository;

import java.util.List;

@Service
public class UserService {

    @Autowired
    private UserRepository repo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User findUserOrThrow(Long id) {
        return repo.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with id " + id));
    }

    /**
     * Create a new account from a validated {@link RegisterRequest}.
     *
     * The role is always forced to ROLE_USER here; callers cannot influence it.
     */
    @Transactional
    public User registerUser(RegisterRequest request) {
        String username = request.getUsername().trim();
        String email = request.getEmail().trim().toLowerCase();

        if (repo.existsByUsername(username)) {
            throw new DuplicateResourceException("That username is already taken.");
        }
        if (repo.existsByEmail(email)) {
            throw new DuplicateResourceException("An account with that email already exists.");
        }

        User user = User.builder()
            .username(username)
            .email(email)
            .password(passwordEncoder.encode(request.getPassword()))
            .phoneNumber(request.getPhoneNumber() == null ? null : request.getPhoneNumber().trim())
            .role(UserRole.ROLE_USER)
            .build();

        return repo.save(user);
    }

    @RlsProtected
    public List<User> getUsers() {
        return repo.findAll();
    }

    @RlsProtected
    public User getUserById(Long id) {
        return findUserOrThrow(id);
    }

    @RlsProtected
    public User getUserByUsername(String username) {
        return repo.findByUsername(username)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with username " + username));
    }

    @RlsProtected
    public User getUserByEmail(String email) {
        return repo.findByEmail(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found with email " + email));
    }

    /**
     * Update mutable profile fields. Role and username are intentionally not
     * editable through this path, so a caller cannot escalate privileges.
     */
    @RlsProtected
    public User updateUser(Long id, User newUserDetails) {
        User user = findUserOrThrow(id);

        user.setEmail(newUserDetails.getEmail());
        user.setPhoneNumber(newUserDetails.getPhoneNumber());

        return repo.save(user);
    }

    @RlsProtected
    public void deleteUser(Long id) {
        User user = findUserOrThrow(id);
        repo.delete(user);
    }
}
