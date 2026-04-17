package net.hfl.panel.service;

import net.hfl.panel.domain.entity.HypervisorNode;
import net.hfl.panel.domain.repository.HypervisorNodeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class MonitoringService {

    private static final Logger log = LoggerFactory.getLogger(MonitoringService.class);

    private final HypervisorNodeRepository nodeRepository;
    private final HypervisorClientService hypervisorClient;

    public MonitoringService(HypervisorNodeRepository nodeRepository,
                              HypervisorClientService hypervisorClient) {
        this.nodeRepository = nodeRepository;
        this.hypervisorClient = hypervisorClient;
    }

    @Scheduled(fixedRate = 30000)  // Every 30 seconds
    @Transactional
    public void collectNodeMetrics() {
        List<HypervisorNode> nodes = nodeRepository.findByStatus(HypervisorNode.NodeStatus.ONLINE);
        for (HypervisorNode node : nodes) {
            try {
                Map<String, Object> metrics = hypervisorClient.getNodeMetrics(node);
                if (metrics != null) {
                    updateNodeMetrics(node, metrics);
                }
            } catch (Exception e) {
                log.warn("Failed to collect metrics from node {}: {}", node.getName(), e.getMessage());
                if (node.getLastHeartbeatAt() != null &&
                    node.getLastHeartbeatAt().isBefore(OffsetDateTime.now().minusMinutes(5))) {
                    node.setStatus(HypervisorNode.NodeStatus.ERROR);
                    nodeRepository.save(node);
                }
            }
        }
    }

    @Scheduled(fixedRate = 60000)  // Every minute
    @Transactional
    public void checkNodeHealth() {
        List<HypervisorNode> allNodes = nodeRepository.findAll();
        for (HypervisorNode node : allNodes) {
            if (node.getStatus() == HypervisorNode.NodeStatus.MAINTENANCE) continue;

            if (node.getLastHeartbeatAt() == null ||
                node.getLastHeartbeatAt().isBefore(OffsetDateTime.now().minusMinutes(2))) {
                if (node.getStatus() == HypervisorNode.NodeStatus.ONLINE) {
                    node.setStatus(HypervisorNode.NodeStatus.ERROR);
                    nodeRepository.save(node);
                    log.warn("Node {} marked as ERROR (no heartbeat)", node.getName());
                }
            }
        }
    }

    @Transactional
    public void registerNodeHeartbeat(UUID nodeId, Map<String, Object> metrics) {
        HypervisorNode node = nodeRepository.findById(nodeId)
                .orElseThrow(() -> new IllegalArgumentException("Node not found"));

        node.setLastHeartbeatAt(OffsetDateTime.now());
        if (node.getStatus() == HypervisorNode.NodeStatus.ERROR ||
            node.getStatus() == HypervisorNode.NodeStatus.OFFLINE) {
            node.setStatus(HypervisorNode.NodeStatus.ONLINE);
        }

        if (metrics != null) {
            updateNodeMetrics(node, metrics);
        }

        nodeRepository.save(node);
    }

    private void updateNodeMetrics(HypervisorNode node, Map<String, Object> metrics) {
        if (metrics.containsKey("cpuTotal"))
            node.setCpuTotal(((Number) metrics.get("cpuTotal")).intValue());
        if (metrics.containsKey("cpuUsed"))
            node.setCpuUsed(((Number) metrics.get("cpuUsed")).intValue());
        if (metrics.containsKey("memoryTotalMb"))
            node.setMemoryTotalMb(((Number) metrics.get("memoryTotalMb")).longValue());
        if (metrics.containsKey("memoryUsedMb"))
            node.setMemoryUsedMb(((Number) metrics.get("memoryUsedMb")).longValue());
        if (metrics.containsKey("diskTotalGb"))
            node.setDiskTotalGb(((Number) metrics.get("diskTotalGb")).longValue());
        if (metrics.containsKey("diskUsedGb"))
            node.setDiskUsedGb(((Number) metrics.get("diskUsedGb")).longValue());

        node.setLastHeartbeatAt(OffsetDateTime.now());
        nodeRepository.save(node);
    }

    public Map<String, Object> getDashboardStats() {
        List<HypervisorNode> allNodes = nodeRepository.findAll();
        long onlineNodes = allNodes.stream()
                .filter(n -> n.getStatus() == HypervisorNode.NodeStatus.ONLINE)
                .count();
        long totalCpu = allNodes.stream().mapToLong(HypervisorNode::getCpuTotal).sum();
        long usedCpu = allNodes.stream().mapToLong(HypervisorNode::getCpuUsed).sum();
        long totalMem = allNodes.stream().mapToLong(HypervisorNode::getMemoryTotalMb).sum();
        long usedMem = allNodes.stream().mapToLong(HypervisorNode::getMemoryUsedMb).sum();

        return Map.of(
                "totalNodes", allNodes.size(),
                "onlineNodes", onlineNodes,
                "totalCpu", totalCpu,
                "usedCpu", usedCpu,
                "totalMemoryMb", totalMem,
                "usedMemoryMb", usedMem,
                "cpuUsagePercent", totalCpu > 0 ? (double) usedCpu / totalCpu * 100 : 0,
                "memoryUsagePercent", totalMem > 0 ? (double) usedMem / totalMem * 100 : 0
        );
    }
}
