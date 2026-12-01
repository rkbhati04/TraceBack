package com.traceback.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Minimal public view of a user, safe to expose on public endpoints such as
 * GET /items. Intentionally omits email, phone number and role.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicUserDTO {
    private Long id;
    private String username;
}
