package net.hfl.panel.service;

import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.secret.SecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import net.hfl.panel.domain.entity.User;
import net.hfl.panel.domain.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class TwoFactorService {

    private final UserRepository userRepository;
    private final SecretGenerator secretGenerator;
    private final CodeVerifier codeVerifier;

    public TwoFactorService(UserRepository userRepository) {
        this.userRepository = userRepository;
        this.secretGenerator = new DefaultSecretGenerator(32);
        this.codeVerifier = new DefaultCodeVerifier(
                new DefaultCodeGenerator(HashingAlgorithm.SHA256, 6),
                new SystemTimeProvider()
        );
    }

    public String generateSecret() {
        return secretGenerator.generate();
    }

    public boolean verifyCode(User user, String code) {
        if (user.getTwoFactorSecret() == null) {
            return false;
        }

        // Check backup codes first
        if (user.getMetadata() != null && user.getMetadata().containsKey("backupCodes")) {
            // Backup code verification logic
        }

        return codeVerifier.isValidCode(user.getTwoFactorSecret(), code);
    }

    @Transactional
    public String enableTwoFactor(User user) {
        String secret = generateSecret();
        user.setTwoFactorSecret(secret);
        user.setTwoFactorEnabled(true);
        user.setTwoFactorMethod("TOTP");
        userRepository.save(user);
        return secret;
    }

    @Transactional
    public void disableTwoFactor(User user) {
        user.setTwoFactorEnabled(false);
        user.setTwoFactorSecret(null);
        user.setTwoFactorMethod(null);
        userRepository.save(user);
    }
}
