package net.hfl.panel.service;

import net.hfl.panel.domain.entity.FirewallPolicy;
import net.hfl.panel.domain.entity.FirewallRule;
import net.hfl.panel.domain.repository.FirewallPolicyRepository;
import net.hfl.panel.domain.repository.FirewallRuleRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class FirewallService {

    private final FirewallPolicyRepository policyRepository;
    private final FirewallRuleRepository ruleRepository;
    private final AuditService auditService;

    public FirewallService(FirewallPolicyRepository policyRepository,
                           FirewallRuleRepository ruleRepository,
                           AuditService auditService) {
        this.policyRepository = policyRepository;
        this.ruleRepository = ruleRepository;
        this.auditService = auditService;
    }

    public Page<FirewallPolicy> listPolicies(UUID organizationId, Pageable pageable) {
        return policyRepository.findByOrganizationId(organizationId, pageable);
    }

    @Transactional
    public FirewallPolicy createPolicy(FirewallPolicy policy, UUID userId) {
        policy = policyRepository.save(policy);
        auditService.log(userId, "firewall.policy.create", "firewall_policy",
                policy.getId().toString(), null, null);
        return policy;
    }

    public List<FirewallRule> getRules(UUID policyId) {
        return ruleRepository.findByPolicyIdOrderByPriorityAsc(policyId);
    }

    @Transactional
    public FirewallRule createRule(UUID policyId, FirewallRule rule, UUID userId) {
        FirewallPolicy policy = policyRepository.findById(policyId)
                .orElseThrow(() -> new IllegalArgumentException("Policy not found"));
        rule.setPolicy(policy);
        rule = ruleRepository.save(rule);
        auditService.log(userId, "firewall.rule.create", "firewall_rule",
                rule.getId().toString(), null, null);
        return rule;
    }

    @Transactional
    public FirewallRule updateRule(UUID ruleId, FirewallRule updates, UUID userId) {
        FirewallRule rule = ruleRepository.findById(ruleId)
                .orElseThrow(() -> new IllegalArgumentException("Rule not found"));

        if (updates.getName() != null) rule.setName(updates.getName());
        if (updates.getAction() != null) rule.setAction(updates.getAction());
        if (updates.getDirection() != null) rule.setDirection(updates.getDirection());
        if (updates.getProtocol() != null) rule.setProtocol(updates.getProtocol());
        if (updates.getSourceAddresses() != null) rule.setSourceAddresses(updates.getSourceAddresses());
        if (updates.getSourcePorts() != null) rule.setSourcePorts(updates.getSourcePorts());
        if (updates.getDestinationAddresses() != null) rule.setDestinationAddresses(updates.getDestinationAddresses());
        if (updates.getDestinationPorts() != null) rule.setDestinationPorts(updates.getDestinationPorts());
        if (updates.getGeoCountries() != null) rule.setGeoCountries(updates.getGeoCountries());
        if (updates.getPriority() != null) rule.setPriority(updates.getPriority());
        if (updates.getEnabled() != null) rule.setEnabled(updates.getEnabled());

        rule = ruleRepository.save(rule);
        auditService.log(userId, "firewall.rule.update", "firewall_rule",
                ruleId.toString(), null, null);
        return rule;
    }

    @Transactional
    public void deleteRule(UUID ruleId, UUID userId) {
        ruleRepository.deleteById(ruleId);
        auditService.log(userId, "firewall.rule.delete", "firewall_rule",
                ruleId.toString(), null, null);
    }

    public List<FirewallRule> getEffectiveRules(UUID organizationId) {
        List<FirewallPolicy> policies = policyRepository
                .findByOrganizationIdAndEnabledOrderByPriorityAsc(organizationId, true);

        return policies.stream()
                .flatMap(p -> ruleRepository.findByPolicyIdAndEnabledOrderByPriorityAsc(p.getId(), true).stream())
                .toList();
    }
}
