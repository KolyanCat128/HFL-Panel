package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "hypervisor_nodes")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class HypervisorNode extends BaseEntity {

    @Column(nullable = false, length = 128)
    private String name;

    @Column(nullable = false)
    private String hostname;

    @Column(name = "ip_address", nullable = false)
    private String ipAddress;

    @Column
    @Builder.Default
    private Integer port = 4443;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    @Builder.Default
    private NodeStatus status = NodeStatus.OFFLINE;

    @Column(name = "node_type", length = 32)
    @Builder.Default
    private String nodeType = "COMPUTE";

    @Column(name = "cpu_total")
    @Builder.Default
    private Integer cpuTotal = 0;

    @Column(name = "cpu_used")
    @Builder.Default
    private Integer cpuUsed = 0;

    @Column(name = "memory_total_mb")
    @Builder.Default
    private Long memoryTotalMb = 0L;

    @Column(name = "memory_used_mb")
    @Builder.Default
    private Long memoryUsedMb = 0L;

    @Column(name = "disk_total_gb")
    @Builder.Default
    private Long diskTotalGb = 0L;

    @Column(name = "disk_used_gb")
    @Builder.Default
    private Long diskUsedGb = 0L;

    @Column(name = "last_heartbeat_at")
    private OffsetDateTime lastHeartbeatAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = Map.of();

    public enum NodeStatus {
        ONLINE, OFFLINE, MAINTENANCE, ERROR, CONNECTING
    }

    public double getCpuUsagePercent() {
        if (cpuTotal == 0) return 0;
        return (double) cpuUsed / cpuTotal * 100;
    }

    public double getMemoryUsagePercent() {
        if (memoryTotalMb == 0) return 0;
        return (double) memoryUsedMb / memoryTotalMb * 100;
    }
}
