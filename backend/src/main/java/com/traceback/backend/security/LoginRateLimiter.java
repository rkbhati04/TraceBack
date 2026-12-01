package com.traceback.backend.security;

import org.springframework.stereotype.Component;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory, per-client login rate limiter.
 *
 * Only failed attempts are counted, so a legitimate user who signs in
 * successfully is never blocked. State is process-local, which is adequate
 * for the current single-instance deployment.
 */
@Component
public class LoginRateLimiter {

    private static final int MAX_FAILURES = 5;
    private static final long WINDOW_MS = 15 * 60 * 1000L; // 15 minutes
    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final Map<String, Deque<Long>> failures = new ConcurrentHashMap<>();

    /** Returns true when the client is still under the failure limit. */
    public boolean isAllowed(String key) {
        Deque<Long> attempts = failures.get(key);
        if (attempts == null) {
            return true;
        }
        long now = System.currentTimeMillis();
        synchronized (attempts) {
            prune(attempts, now);
            return attempts.size() < MAX_FAILURES;
        }
    }

    public void recordFailure(String key) {
        long now = System.currentTimeMillis();
        if (failures.size() > MAX_TRACKED_CLIENTS) {
            failures.clear();
        }
        Deque<Long> attempts = failures.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (attempts) {
            prune(attempts, now);
            attempts.addLast(now);
        }
    }

    public void reset(String key) {
        failures.remove(key);
    }

    private void prune(Deque<Long> attempts, long now) {
        while (!attempts.isEmpty() && now - attempts.peekFirst() > WINDOW_MS) {
            attempts.pollFirst();
        }
    }
}
