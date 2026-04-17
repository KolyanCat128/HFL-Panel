package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.ApiResponse;
import net.hfl.panel.domain.entity.BillingPlan;
import net.hfl.panel.service.BillingService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/v1/billing")
public class BillingController {

    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping("/plans")
    public ResponseEntity<ApiResponse<List<BillingPlan>>> getPlans() {
        return ResponseEntity.ok(ApiResponse.ok(billingService.getPublicPlans()));
    }

    @PostMapping("/plans")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<BillingPlan>> createPlan(
            @RequestBody BillingPlan plan) {
        return ResponseEntity.ok(ApiResponse.ok(billingService.createPlan(plan, null)));
    }
}
