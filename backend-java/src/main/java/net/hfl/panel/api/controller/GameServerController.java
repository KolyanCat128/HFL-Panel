package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.*;
import net.hfl.panel.security.HflUserPrincipal;
import net.hfl.panel.service.GameServerService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/v1/gameservers")
public class GameServerController {

    private final GameServerService gsService;

    public GameServerController(GameServerService gsService) {
        this.gsService = gsService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<GameServerResponse>>> listServers(
            @AuthenticationPrincipal HflUserPrincipal principal,
            @PageableDefault(size = 20) Pageable pageable) {
        Page<GameServerResponse> page = gsService.listServers(principal.organizationId(), pageable);
        return ResponseEntity.ok(ApiResponse.ok(new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(),
                page.getTotalElements(), page.getTotalPages(), page.isFirst(), page.isLast()
        )));
    }

    @GetMapping("/{serverId}")
    public ResponseEntity<ApiResponse<GameServerResponse>> getServer(@PathVariable UUID serverId) {
        return ResponseEntity.ok(ApiResponse.ok(gsService.getServer(serverId)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ResponseEntity<ApiResponse<GameServerResponse>> createServer(
            @RequestBody GameServerCreateRequest request,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        GameServerResponse gs = gsService.createServer(request, principal.organizationId(), principal.userId());
        return ResponseEntity.ok(ApiResponse.ok("Server installation initiated", gs));
    }

    @PostMapping("/{serverId}/start")
    public ResponseEntity<ApiResponse<GameServerResponse>> startServer(
            @PathVariable UUID serverId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(gsService.startServer(serverId, principal.userId())));
    }

    @PostMapping("/{serverId}/stop")
    public ResponseEntity<ApiResponse<GameServerResponse>> stopServer(
            @PathVariable UUID serverId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(gsService.stopServer(serverId, principal.userId())));
    }

    @PostMapping("/{serverId}/restart")
    public ResponseEntity<ApiResponse<GameServerResponse>> restartServer(
            @PathVariable UUID serverId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(gsService.restartServer(serverId, principal.userId())));
    }

    @PostMapping("/{serverId}/update")
    @PreAuthorize("hasAnyRole('ADMIN','OPERATOR')")
    public ResponseEntity<ApiResponse<GameServerResponse>> updateServer(
            @PathVariable UUID serverId,
            @AuthenticationPrincipal HflUserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.ok(gsService.updateServer(serverId, principal.userId())));
    }

    @PostMapping("/{serverId}/rcon")
    public ResponseEntity<ApiResponse<String>> sendRcon(
            @PathVariable UUID serverId,
            @RequestBody RconRequest request) {
        String result = gsService.sendRconCommand(serverId, request.command());
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    public record RconRequest(String command) {}
}
