package com.traceback.backend.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * In-memory limit on password reset requests, keyed by client IP.
 *
 * This stops one caller from using the endpoint as an email cannon. State is
 * process-local, which is adequate for the current single-instance
 * deployment. The cap and window are configurable so a shared network (many
 * users behind one public IP) can be given more headroom without a code
 * change.
 */
@Component
public class PasswordResetRateLimiter {

    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final int maxRequests;
    private final long windowMs;
    private final Map<String, Deque<Long>> requests = new ConcurrentHashMap<>();

    public PasswordResetRateLimiter(
            @Value("${app.password-reset.max-requests:20}") int maxRequests,
            @Value("${app.password-reset.window-minutes:15}") long windowMinutes) {
        this.maxRequests = maxRequests;
        this.windowMs = windowMinutes * 60 * 1000L;
    }

    public boolean isAllowed(String key) {
        Deque<Long> attempts = requests.get(key);
        if (attempts == null) {
            return true;
        }
        long now = System.currentTimeMillis();
        synchronized (attempts) {
            prune(attempts, now);
            return attempts.size() < maxRequests;
        }
    }

    public void record(String key) {
        long now = System.currentTimeMillis();
        if (requests.size() > MAX_TRACKED_CLIENTS) {
            requests.clear();
        }
        Deque<Long> attempts = requests.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (attempts) {
            prune(attempts, now);
            attempts.addLast(now);
        }
    }

    private void prune(Deque<Long> attempts, long now) {
        while (!attempts.isEmpty() && now - attempts.peekFirst() > windowMs) {
            attempts.pollFirst();
        }
    }
}
