package com.traceback.backend.controller;

import com.traceback.backend.config.SecurityConfig;
import com.traceback.backend.security.CustomUserDetailsService;
import com.traceback.backend.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(HealthController.class)
@Import(SecurityConfig.class)
class HealthControllerTest {
    @Autowired MockMvc mvc;
    @MockBean JwtUtil jwtUtil;
    @MockBean CustomUserDetailsService users;

    @Test
    void anonymousGetReturnsOnlyLiveness() throws Exception {
        mvc.perform(get("/health"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_PLAIN))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(content().string("OK"));
    }

    @Test
    void permissionDoesNotExtendToOtherMethodsOrPaths() throws Exception {
        mvc.perform(post("/health")).andExpect(status().isForbidden());
        mvc.perform(get("/health/details")).andExpect(status().isForbidden());
        mvc.perform(get("/auth/me")).andExpect(status().isForbidden());
    }
}
