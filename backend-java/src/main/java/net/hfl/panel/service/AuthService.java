package net.hfl.panel.service;

import net.hfl.panel.api.dto.*;
import net.hfl.panel.domain.entity.Organization;
import net.hfl.panel.domain.entity.User;
import net.hfl.panel.domain.repository.OrganizationRepository;
import net.hfl.panel.domain.repository.UserRepository;
import net.hfl.panel.security.JwtTokenProvider;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final OrganizationRepository organizationRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final AuditService auditService;
    private final TwoFactorService twoFactorService;

    public AuthService(UserRepository userRepository,
                       OrganizationRepository organizationRepository,
                       PasswordEncoder passwordEncoder,
                       JwtTokenProvider jwtTokenProvider,
                       AuditService auditService,
                       TwoFactorService twoFactorService) {
        this.userRepository = userRepository;
        this.organizationRepository = organizationRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.auditService = auditService;
        this.twoFactorService = twoFactorService;
    }

    @Transactional
    public AuthResponse login(AuthRequest request, String ipAddress, String userAgent) {
        User user = userRepository.findByUsernameOrEmail(request.login(), request.login())
                .orElseThrow(() -> new AuthException("Invalid credentials"));

        if (user.isLocked()) {
            throw new AuthException("Account is locked until " + user.getLockedUntil());
        }

        if (user.getStatus() != User.UserStatus.ACTIVE) {
            throw new AuthException("Account is " + user.getStatus().name().toLowerCase());
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            handleFailedLogin(user);
            throw new AuthException("Invalid credentials");
        }

        if (Boolean.TRUE.equals(user.getTwoFactorEnabled())) {
            if (request.twoFactorCode() == null || request.twoFactorCode().isEmpty()) {
                return AuthResponse.twoFactorRequired();
            }
            if (!twoFactorService.verifyCode(user, request.twoFactorCode())) {
                throw new AuthException("Invalid 2FA code");
            }
        }

        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setLastLoginAt(OffsetDateTime.now());
        user.setLastLoginIp(ipAddress);
        userRepository.save(user);

        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);

        auditService.log(user.getId(), "auth.login", "user", user.getId().toString(),
                ipAddress, userAgent);

        return AuthResponse.success(accessToken, refreshToken, 900, toUserResponse(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByUsername(request.username())) {
            throw new AuthException("Username already exists");
        }
        if (userRepository.existsByEmail(request.email())) {
            throw new AuthException("Email already exists");
        }

        Organization org = null;
        if (request.organizationName() != null && !request.organizationName().isBlank()) {
            String slug = request.organizationName().toLowerCase().replaceAll("[^a-z0-9]+", "-");
            org = Organization.builder()
                    .name(request.organizationName())
                    .slug(slug + "-" + UUID.randomUUID().toString().substring(0, 8))
                    .build();
            org = organizationRepository.save(org);
        }

        User user = User.builder()
                .username(request.username())
                .email(request.email())
                .passwordHash(passwordEncoder.encode(request.password()))
                .firstName(request.firstName())
                .lastName(request.lastName())
                .locale(request.locale() != null ? request.locale() : "en")
                .role(User.UserRole.USER)
                .organization(org)
                .build();

        user = userRepository.save(user);

        String accessToken = jwtTokenProvider.generateAccessToken(user);
        String refreshToken = jwtTokenProvider.generateRefreshToken(user);

        auditService.log(user.getId(), "auth.register", "user", user.getId().toString(), null, null);

        return AuthResponse.success(accessToken, refreshToken, 900, toUserResponse(user));
    }

    @Transactional
    public AuthResponse refreshToken(String refreshToken) {
        if (!jwtTokenProvider.validateToken(refreshToken)) {
            throw new AuthException("Invalid refresh token");
        }

        UUID userId = jwtTokenProvider.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AuthException("User not found"));

        if (user.getStatus() != User.UserStatus.ACTIVE) {
            throw new AuthException("Account is not active");
        }

        String newAccessToken = jwtTokenProvider.generateAccessToken(user);
        String newRefreshToken = jwtTokenProvider.generateRefreshToken(user);

        return AuthResponse.success(newAccessToken, newRefreshToken, 900, toUserResponse(user));
    }

    private void handleFailedLogin(User user) {
        int attempts = user.getFailedLoginAttempts() + 1;
        user.setFailedLoginAttempts(attempts);

        if (attempts >= 5) {
            user.setLockedUntil(OffsetDateTime.now().plusMinutes(15));
        } else if (attempts >= 10) {
            user.setLockedUntil(OffsetDateTime.now().plusHours(1));
        }

        userRepository.save(user);
    }

    public UserResponse toUserResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getFirstName(),
                user.getLastName(),
                user.getAvatarUrl(),
                user.getRole().name(),
                user.getLocale(),
                user.getOrganization() != null ? user.getOrganization().getId() : null,
                user.getOrganization() != null ? user.getOrganization().getName() : null,
                user.getEmailVerified(),
                user.getTwoFactorEnabled(),
                user.getStatus().name(),
                user.getCreatedAt(),
                user.getLastLoginAt()
        );
    }

    public static class AuthException extends RuntimeException {
        public AuthException(String message) {
            super(message);
        }
    }
}
