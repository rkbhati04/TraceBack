package com.traceback.backend.controller;

import com.traceback.backend.dto.AuthRequest;
import com.traceback.backend.dto.AuthResponse;
import com.traceback.backend.dto.ForgotPasswordRequest;
import com.traceback.backend.dto.RegisterRequest;
import com.traceback.backend.dto.ResetPasswordRequest;
import com.traceback.backend.dto.UserResponseDTO;
import com.traceback.backend.exception.TooManyRequestsException;
import com.traceback.backend.model.User;
import com.traceback.backend.security.JwtUtil;
import com.traceback.backend.security.LoginRateLimiter;
import com.traceback.backend.security.PasswordResetRateLimiter;
import com.traceback.backend.service.PasswordResetService;
import com.traceback.backend.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import java.util.Map;

@RestController
@RequestMapping("/auth")
public class AuthController {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserService userService;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private LoginRateLimiter loginRateLimiter;

    @Autowired
    private PasswordResetService passwordResetService;

    @Autowired
    private PasswordResetRateLimiter passwordResetRateLimiter;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody AuthRequest authRequest,
                                              HttpServletRequest request) {
        // Key on IP + username so a single account cannot be brute-forced
        // even if the forwarded client IP is spoofed.
        String clientKey = clientIp(request) + "|" + authRequest.getUsername().trim().toLowerCase();

        if (!loginRateLimiter.isAllowed(clientKey)) {
            throw new TooManyRequestsException(
                    "Too many failed login attempts. Please try again in a few minutes.");
        }

        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            authRequest.getUsername(), authRequest.getPassword())
            );

            SecurityContextHolder.getContext().setAuthentication(authentication);
            loginRateLimiter.reset(clientKey);

            UserDetails userDetails = (UserDetails) authentication.getPrincipal();
            String jwt = jwtUtil.generateToken(userDetails);

            return ResponseEntity.ok(new AuthResponse(jwt));
        } catch (AuthenticationException ex) {
            loginRateLimiter.recordFailure(clientKey);
            // Generic message: do not reveal whether the username exists.
            throw new BadCredentialsException("Invalid username or password.");
        }
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponseDTO> register(@Valid @RequestBody RegisterRequest registerRequest) {
        User registeredUser = userService.registerUser(registerRequest);

        UserResponseDTO dto = UserResponseDTO.builder()
                .id(registeredUser.getId())
                .username(registeredUser.getUsername())
                .email(registeredUser.getEmail())
                .phoneNumber(registeredUser.getPhoneNumber())
                .role(registeredUser.getRole())
                .createdAt(registeredUser.getCreatedAt())
                .build();

        return ResponseEntity.status(HttpStatus.CREATED).body(dto);
    }

    /**
     * Start a password reset. The response is deliberately the same whether
     * or not the address belongs to an account.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<Map<String, String>> forgotPassword(
            @Valid @RequestBody ForgotPasswordRequest body,
            HttpServletRequest request) {

        String key = clientIp(request);
        if (!passwordResetRateLimiter.isAllowed(key)) {
            throw new TooManyRequestsException(
                    "Too many reset requests. Please try again in a few minutes.");
        }
        passwordResetRateLimiter.record(key);

        passwordResetService.requestReset(body.getEmail());

        return ResponseEntity.ok(Map.of(
                "message",
                "If an account exists for that email, a reset link is on its way."));
    }

    /**
     * Finish a password reset with the single-use token from the email link.
     */
    @PostMapping("/reset-password")
    public ResponseEntity<Map<String, String>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest body) {

        passwordResetService.resetPassword(body.getToken(), body.getPassword());

        return ResponseEntity.ok(Map.of(
                "message",
                "Your password has been updated. You can sign in now."));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponseDTO> getCurrentUser(java.security.Principal principal) {
        User user = userService.getUserByUsername(principal.getName());
        UserResponseDTO dto = UserResponseDTO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .email(user.getEmail())
                .phoneNumber(user.getPhoneNumber())
                .role(user.getRole())
                .createdAt(user.getCreatedAt())
                .build();
        return ResponseEntity.ok(dto);
    }

    /**
     * Best-effort client IP extraction. Render terminates TLS and sets
     * X-Forwarded-For, so prefer the first address in that header.
     */
    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
