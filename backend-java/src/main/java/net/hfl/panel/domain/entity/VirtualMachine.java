package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "virtual_machines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VirtualMachine extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "node_id")
    private HypervisorNode node;

    @Column(nullable = false)
    private String name;

    private String hostname;

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    @Builder.Default
    private VmStatus status = VmStatus.STOPPED;

    @Column(name = "os_type", length = 64)
    private String osType;

    @Column(name = "os_version", length = 64)
    private String osVersion;

    @Column(name = "cpu_cores")
    @Builder.Default
    private Integer cpuCores = 1;

    @Column(name = "memory_mb")
    @Builder.Default
    private Integer memoryMb = 1024;

    @Column(name = "disk_gb")
    @Builder.Default
    private Integer diskGb = 20;

    @Column(name = "disk_format", length = 16)
    @Builder.Default
    private String diskFormat = "qcow2";

    @Column(name = "ip_address")
    private String ipAddress;

    @Column(name = "ipv6_address")
    private String ipv6Address;

    @Column(name = "mac_address")
    private String macAddress;

    @Column(name = "vnc_port")
    private Integer vncPort;

    @Column(name = "vnc_password", length = 64)
    private String vncPassword;

    @Column(name = "boot_order", length = 32)
    @Builder.Default
    private String bootOrder = "hd,cdrom";

    @Column(name = "iso_path", length = 512)
    private String isoPath;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = Map.of();

    public enum VmStatus {
        CREATING, STOPPED, STARTING, RUNNING, STOPPING, PAUSED,
        SUSPENDED, MIGRATING, ERROR, DELETING, DELETED
    }
}
