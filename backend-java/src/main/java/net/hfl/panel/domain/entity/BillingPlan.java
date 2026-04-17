package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "billing_plans")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BillingPlan extends BaseEntity {

    @Column(nullable = false, length = 128)
    private String name;

    @Column(nullable = false, unique = true, length = 128)
    private String slug;

    private String description;

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String type = "SUBSCRIPTION";

    @Column(name = "billing_period", length = 32)
    @Builder.Default
    private String billingPeriod = "MONTHLY";

    @Column(name = "price_cents", nullable = false)
    @Builder.Default
    private Long priceCents = 0L;

    @Column(length = 3)
    @Builder.Default
    private String currency = "USD";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> features = Map.of();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> limits = Map.of();

    @Column(name = "is_public")
    @Builder.Default
    private Boolean isPublic = true;

    @Column(name = "sort_order")
    @Builder.Default
    private Integer sortOrder = 0;
}
