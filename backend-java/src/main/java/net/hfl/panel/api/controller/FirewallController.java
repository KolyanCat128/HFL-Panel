package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.ApiResponse;
import net.hfl.panel.domain.entity.FirewallPolicy;
import net.hfl.panel.domain.entity.FirewallRule;
import net.hfl.panel.security.HflUserPrincipal;
import net.hfl.panel.service.FirewallService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/v1/firewall")
@PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
public class FirewallController {

    private final FirewallService firewallService;

    public FirewallController(FirewallService firewallService) {
        this.firewallService = firewallService;
    }

    @GetMapping("/policies")
    public ResponseEntity<ApiResponse<Page<FirewallPolicy>>> listPolicies(
            @AuthenticationPrincipal HflUserPrincipal principal,
            Pageable pageable) {
        return ResponseEntity.ok(ApiResponse.ok(
                firewallService.listPolicies(principal.organizationId(), pageable)));
    }

    @PostMapping("/policies")
    public ResponseEntity<ApiResponse<FirewallPolicy>> createPolicy(
            @RequestBody FirewallPolicy policy,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                firewallService.createPolicy(policy, principal.userId())));
    }

    @GetMapping("/policies/{policyId}/rules")
    public ResponseEntity<ApiResponse<List<FirewallRule>>> getRules(@PathVariable UUID policyId) {
        return ResponseEntity.ok(ApiResponse.ok(firewallService.getRules(policyId)));
    }

    @PostMapping("/policies/{policyId}/rules")
    public ResponseEntity<ApiResponse<FirewallRule>> createRule(
            @PathVariable UUID policyId,
            @RequestBody FirewallRule rule,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                firewallService.createRule(policyId, rule, principal.userId())));
    }

    @PutMapping("/rules/{ruleId}")
    public ResponseEntity<ApiResponse<FirewallRule>> updateRule(
            @PathVariable UUID ruleId,
            @RequestBody FirewallRule rule,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                firewallService.updateRule(ruleId, rule, principal.userId())));
    }

    @DeleteMapping("/rules/{ruleId}")
    public ResponseEntity<ApiResponse<Void>> deleteRule(
            @PathVariable UUID ruleId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        firewallService.deleteRule(ruleId, principal.userId());
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
