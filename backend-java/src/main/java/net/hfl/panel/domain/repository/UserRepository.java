package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);
    Optional<User> findByUsernameOrEmail(String username, String email);
    boolean existsByUsername(String username);
    boolean existsByEmail(String email);
    Page<User> findByOrganizationId(UUID organizationId, Pageable pageable);
    Page<User> findByRole(User.UserRole role, Pageable pageable);
    Page<User> findByStatus(User.UserStatus status, Pageable pageable);

    @Query("SELECT u FROM User u WHERE u.organization.id = :orgId AND (LOWER(u.username) LIKE LOWER(CONCAT('%',:query,'%')) OR LOWER(u.email) LIKE LOWER(CONCAT('%',:query,'%')))")
    Page<User> searchInOrganization(UUID orgId, String query, Pageable pageable);
}
