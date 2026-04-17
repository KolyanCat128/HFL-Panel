package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.FirewallRule;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface FirewallRuleRepository extends JpaRepository<FirewallRule, UUID> {
    List<FirewallRule> findByPolicyIdOrderByPriorityAsc(UUID policyId);
    List<FirewallRule> findByPolicyIdAndEnabledOrderByPriorityAsc(UUID policyId, Boolean enabled);
    void deleteByPolicyId(UUID policyId);
}
