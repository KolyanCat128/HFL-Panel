package net.hfl.panel.security;

import java.util.UUID;

public record HflUserPrincipal(
    UUID userId,
    String username,
    String email,
    String role,
    UUID organizationId
) {}
