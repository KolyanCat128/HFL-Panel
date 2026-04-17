package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "firewall_rules")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FirewallRule extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "policy_id", nullable = false)
    private FirewallPolicy policy;

    private String name;

    @Column(nullable = false, length = 16)
    @Builder.Default
    private String action = "ALLOW";

    @Column(nullable = false, length = 16)
    @Builder.Default
    private String direction = "INBOUND";

    @Column(length = 16)
    @Builder.Default
    private String protocol = "TCP";

    @Column(name = "source_addresses", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private String[] sourceAddresses;

    @Column(name = "source_ports", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private String[] sourcePorts;

    @Column(name = "destination_addresses", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private String[] destinationAddresses;

    @Column(name = "destination_ports", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private String[] destinationPorts;

    @Column(name = "geo_countries", columnDefinition = "TEXT[]")
    @JdbcTypeCode(SqlTypes.ARRAY)
    private String[] geoCountries;

    @Column(length = 128)
    private String application;

    @Column(name = "log_enabled")
    @Builder.Default
    private Boolean logEnabled = false;

    @Column
    @Builder.Default
    private Integer priority = 100;

    @Column
    @Builder.Default
    private Boolean enabled = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = Map.of();
}
