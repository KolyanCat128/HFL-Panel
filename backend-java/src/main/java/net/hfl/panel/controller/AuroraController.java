package net.hfl.panel.controller;

import lombok.RequiredArgsConstructor;
import net.hfl.panel.dto.ApiResponse;
import net.hfl.panel.service.AuroraAiService;
import net.hfl.panel.service.AuroraAiService.ChatMessage;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/aurora")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class AuroraController {

    private final AuroraAiService auroraService;

    public record ChatRequest(List<ChatMessage> history, String message) {}
    public record ConfigRequest(String configType, Map<String, Object> parameters) {}
    public record PluginRequest(String runtime, String name, String description, List<String> events) {}
    public record FlowRequest(String description) {}
    public record TroubleshootRequest(String issue, Map<String, Object> context) {}

    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<String>> chat(@RequestBody ChatRequest req) {
        String response = auroraService.chat(
                req.history() != null ? req.history() : List.of(),
                req.message()
        );
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    @PostMapping(value = "/chat/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public Flux<String> chatStream(@RequestBody ChatRequest req) {
        return auroraService.chatStream(
                req.history() != null ? req.history() : List.of(),
                req.message()
        ).map(chunk -> "data: " + chunk.replace("\n", "\\n") + "\n\n");
    }

    @PostMapping("/generate/config")
    public ResponseEntity<ApiResponse<String>> generateConfig(@RequestBody ConfigRequest req) {
        String config = auroraService.generateConfig(req.configType(), req.parameters());
        return ResponseEntity.ok(ApiResponse.success(config));
    }

    @PostMapping("/generate/plugin")
    public ResponseEntity<ApiResponse<String>> generatePlugin(@RequestBody PluginRequest req) {
        String code = auroraService.generatePlugin(req.runtime(), req.name(), req.description(), req.events());
        return ResponseEntity.ok(ApiResponse.success(code));
    }

    @PostMapping("/generate/flow")
    public ResponseEntity<ApiResponse<String>> generateFlow(@RequestBody FlowRequest req) {
        String flow = auroraService.generateFlow(req.description());
        return ResponseEntity.ok(ApiResponse.success(flow));
    }

    @PostMapping("/analyze/metrics")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> analyzeMetrics(@RequestBody Map<String, Object> metricsData) {
        String analysis = auroraService.analyzeMetrics(metricsData);
        return ResponseEntity.ok(ApiResponse.success(analysis));
    }

    @PostMapping("/troubleshoot")
    public ResponseEntity<ApiResponse<String>> troubleshoot(@RequestBody TroubleshootRequest req) {
        String resolution = auroraService.troubleshoot(req.issue(), req.context());
        return ResponseEntity.ok(ApiResponse.success(resolution));
    }

    @GetMapping("/models")
    public ResponseEntity<ApiResponse<List<String>>> listModels() {
        return ResponseEntity.ok(ApiResponse.success(auroraService.listModels()));
    }

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        boolean available = auroraService.isAvailable();
        return ResponseEntity.ok(ApiResponse.success(Map.of(
                "available", available,
                "models", available ? auroraService.listModels() : List.of()
        )));
    }
}
