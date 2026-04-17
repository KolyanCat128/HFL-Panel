package net.hfl.panel.service;

import net.hfl.panel.domain.entity.HypervisorNode;
import net.hfl.panel.domain.entity.VirtualMachine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Service
public class HypervisorClientService {

    private static final Logger log = LoggerFactory.getLogger(HypervisorClientService.class);

    private final RestClient restClient;

    public HypervisorClientService(RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.build();
    }

    public void createVm(HypervisorNode node, VirtualMachine vm) {
        String url = buildUrl(node, "/api/v1/vms");
        try {
            restClient.post()
                    .uri(url)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "id", vm.getId().toString(),
                            "name", vm.getName(),
                            "cpuCores", vm.getCpuCores(),
                            "memoryMb", vm.getMemoryMb(),
                            "diskGb", vm.getDiskGb(),
                            "diskFormat", vm.getDiskFormat(),
                            "isoPath", vm.getIsoPath() != null ? vm.getIsoPath() : "",
                            "bootOrder", vm.getBootOrder()
                    ))
                    .retrieve()
                    .toBodilessEntity();
            log.info("VM creation command sent to node {} for VM {}", node.getName(), vm.getId());
        } catch (Exception e) {
            log.error("Failed to send VM creation command to node {}: {}", node.getName(), e.getMessage());
            throw new RuntimeException("Hypervisor communication failed: " + e.getMessage(), e);
        }
    }

    public void startVm(HypervisorNode node, VirtualMachine vm) {
        post(node, "/api/v1/vms/" + vm.getId() + "/start", Map.of());
    }

    public void stopVm(HypervisorNode node, VirtualMachine vm) {
        post(node, "/api/v1/vms/" + vm.getId() + "/stop", Map.of("force", false));
    }

    public void forceStopVm(HypervisorNode node, VirtualMachine vm) {
        post(node, "/api/v1/vms/" + vm.getId() + "/stop", Map.of("force", true));
    }

    public void deleteVm(HypervisorNode node, VirtualMachine vm) {
        String url = buildUrl(node, "/api/v1/vms/" + vm.getId());
        restClient.delete().uri(url).retrieve().toBodilessEntity();
    }

    public void createSnapshot(HypervisorNode node, VirtualMachine vm, String snapshotName) {
        post(node, "/api/v1/vms/" + vm.getId() + "/snapshots", Map.of("name", snapshotName));
    }

    public void migrateVm(HypervisorNode sourceNode, HypervisorNode targetNode, VirtualMachine vm, boolean live) {
        post(sourceNode, "/api/v1/vms/" + vm.getId() + "/migrate", Map.of(
                "targetHost", targetNode.getIpAddress(),
                "targetPort", targetNode.getPort(),
                "live", live
        ));
    }

    public Map<String, Object> getNodeMetrics(HypervisorNode node) {
        String url = buildUrl(node, "/api/v1/metrics");
        return restClient.get().uri(url).retrieve().body(Map.class);
    }

    private void post(HypervisorNode node, String path, Object body) {
        String url = buildUrl(node, path);
        restClient.post()
                .uri(url)
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity();
    }

    private String buildUrl(HypervisorNode node, String path) {
        return "https://" + node.getIpAddress() + ":" + node.getPort() + path;
    }
}
