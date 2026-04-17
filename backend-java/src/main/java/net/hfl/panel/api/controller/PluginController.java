package net.hfl.panel.api.controller;

import net.hfl.panel.api.dto.ApiResponse;
import net.hfl.panel.plugin.PluginManager;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/plugins")
@PreAuthorize("hasRole('ADMIN')")
public class PluginController {

    private final PluginManager pluginManager;

    public PluginController(PluginManager pluginManager) {
        this.pluginManager = pluginManager;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listPlugins() {
        var plugins = pluginManager.getLoadedPlugins().stream()
                .map(lp -> Map.<String, Object>of(
                        "id", lp.meta().id(),
                        "name", lp.meta().name(),
                        "version", lp.meta().version(),
                        "author", lp.meta().author(),
                        "runtime", lp.meta().runtime().name()
                ))
                .toList();
        return ResponseEntity.ok(ApiResponse.success(plugins));
    }

    @PostMapping("/{pluginId}/disable")
    public ResponseEntity<ApiResponse<Void>> disablePlugin(@PathVariable String pluginId) {
        boolean result = pluginManager.disablePlugin(pluginId);
        if (result) {
            return ResponseEntity.ok(ApiResponse.success(null));
        }
        return ResponseEntity.badRequest().body(ApiResponse.error("Plugin not found or already disabled"));
    }

    @PostMapping("/{pluginId}/reload")
    public ResponseEntity<ApiResponse<Void>> reloadPlugin(@PathVariable String pluginId) {
        boolean result = pluginManager.reloadPlugin(pluginId);
        if (result) {
            return ResponseEntity.ok(ApiResponse.success(null));
        }
        return ResponseEntity.badRequest().body(ApiResponse.error("Plugin reload failed"));
    }

    @PostMapping("/scan")
    public ResponseEntity<ApiResponse<Void>> scanPlugins() {
        pluginManager.scanAndLoad();
        return ResponseEntity.ok(ApiResponse.success(null));
    }

    @PutMapping("/{pluginId}/config")
    public ResponseEntity<ApiResponse<Void>> updateConfig(
            @PathVariable String pluginId,
            @RequestBody Map<String, Object> config) {
        pluginManager.updatePluginConfig(pluginId, config);
        return ResponseEntity.ok(ApiResponse.success(null));
    }
}
