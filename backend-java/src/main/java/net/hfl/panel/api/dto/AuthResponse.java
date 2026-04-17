package net.hfl.panel.api.dto;

public record AuthResponse(
    String accessToken,
    String refreshToken,
    long expiresIn,
    UserResponse user,
    boolean requiresTwoFactor
) {
    public static AuthResponse twoFactorRequired() {
        return new AuthResponse(null, null, 0, null, true);
    }

    public static AuthResponse success(String accessToken, String refreshToken, long expiresIn, UserResponse user) {
        return new AuthResponse(accessToken, refreshToken, expiresIn, user, false);
    }
}
