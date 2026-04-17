package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.*;
import net.hfl.panel.security.HflUserPrincipal;
import net.hfl.panel.service.VirtualMachineService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/vms")
public class VirtualMachineController {

    private final VirtualMachineService vmService;

    public VirtualMachineController(VirtualMachineService vmService) {
        this.vmService = vmService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR','USER')")
    public ResponseEntity<ApiResponse<PageResponse<VmResponse>>> listVms(
            @AuthenticationPrincipal HflUserPrincipal principal,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<VmResponse> page = vmService.listVms(principal.organizationId(), pageable);
        return ResponseEntity.ok(ApiResponse.ok(toPageResponse(page)));
    }

    @GetMapping("/{vmId}")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR','USER')")
    public ResponseEntity<ApiResponse<VmResponse>> getVm(@PathVariable UUID vmId) {
        return ResponseEntity.ok(ApiResponse.ok(vmService.getVm(vmId)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ResponseEntity<ApiResponse<VmResponse>> createVm(
            @RequestBody VmCreateRequest request,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        VmResponse vm = vmService.createVm(request, principal.organizationId(), principal.userId());
        return ResponseEntity.ok(ApiResponse.ok("VM creation initiated", vm));
    }

    @PostMapping("/{vmId}/start")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR','USER')")
    public ResponseEntity<ApiResponse<VmResponse>> startVm(
            @PathVariable UUID vmId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(vmService.startVm(vmId, principal.userId())));
    }

    @PostMapping("/{vmId}/stop")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR','USER')")
    public ResponseEntity<ApiResponse<VmResponse>> stopVm(
            @PathVariable UUID vmId,
            @RequestParam(defaultValue = "false") boolean force,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(vmService.stopVm(vmId, principal.userId(), force)));
    }

    @DeleteMapping("/{vmId}")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ResponseEntity<ApiResponse<Void>> deleteVm(
            @PathVariable UUID vmId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        vmService.deleteVm(vmId, principal.userId());
        return ResponseEntity.ok(ApiResponse.ok("VM deletion initiated", null));
    }

    @PostMapping("/{vmId}/snapshot")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ResponseEntity<ApiResponse<VmResponse>> createSnapshot(
            @PathVariable UUID vmId,
            @RequestBody SnapshotRequest request,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                vmService.createSnapshot(vmId, request.name(), request.description(), principal.userId())));
    }

    @PostMapping("/{vmId}/migrate")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<VmResponse>> migrateVm(
            @PathVariable UUID vmId,
            @RequestBody MigrateRequest request,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(
                vmService.migrateVm(vmId, request.targetNodeId(), request.live(), principal.userId())));
    }

    private <T> PageResponse<T> toPageResponse(Page<T> page) {
        return new PageResponse<>(page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isFirst(), page.isLast());
    }

    public record SnapshotRequest(String name, String description) {}
    public record MigrateRequest(UUID targetNodeId, boolean live) {}
}
