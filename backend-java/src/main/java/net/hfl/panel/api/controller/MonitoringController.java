package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.ApiResponse;
import net.hfl.panel.service.MonitoringService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/v1/monitoring")
public class MonitoringController {

    private final MonitoringService monitoringService;

    public MonitoringController(MonitoringService monitoringService) {
        this.monitoringService = monitoringService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.ok(monitoringService.getDashboardStats()));
    }

    @PostMapping("/nodes/{nodeId}/heartbeat")
    public ResponseEntity<ApiResponse<Void>> nodeHeartbeat(
            @PathVariable UUID nodeId,
            @RequestBody Map<String, Object> metrics) {
        monitoringService.registerNodeHeartbeat(nodeId, metrics);
        return ResponseEntity.ok(ApiResponse.ok(null));
    }
}
