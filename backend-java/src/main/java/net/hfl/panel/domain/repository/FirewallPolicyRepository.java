package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.FirewallPolicy;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface FirewallPolicyRepository extends JpaRepository<FirewallPolicy, UUID> {
    Page<FirewallPolicy> findByOrganizationId(UUID orgId, Pageable pageable);
    List<FirewallPolicy> findByOrganizationIdAndEnabledOrderByPriorityAsc(UUID orgId, Boolean enabled);
}
