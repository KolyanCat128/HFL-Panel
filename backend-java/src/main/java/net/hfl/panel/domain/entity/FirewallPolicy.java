package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "firewall_policies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FirewallPolicy extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    @Column(nullable = false)
    private String name;

    private String description;

    @Column(name = "default_action", length = 16)
    @Builder.Default
    private String defaultAction = "DROP";

    @Column
    @Builder.Default
    private Integer priority = 100;

    @Column
    @Builder.Default
    private Boolean enabled = true;
}
