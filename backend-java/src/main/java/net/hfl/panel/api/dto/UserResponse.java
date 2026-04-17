package net.hfl.panel.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record UserResponse(
    UUID id,
    String username,
    String email,
    String firstName,
    String lastName,
    String avatarUrl,
    String role,
    String locale,
    UUID organizationId,
    String organizationName,
    boolean emailVerified,
    boolean twoFactorEnabled,
    String status,
    OffsetDateTime createdAt,
    OffsetDateTime lastLoginAt
) {}
