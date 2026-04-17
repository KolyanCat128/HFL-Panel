package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "invoices")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Invoice extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id", nullable = false)
    private Organization organization;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    private Subscription subscription;

    @Column(nullable = false, unique = true, length = 64)
    private String number;

    @Column(length = 32)
    @Builder.Default
    private String status = "DRAFT";

    @Column(name = "subtotal_cents")
    @Builder.Default
    private Long subtotalCents = 0L;

    @Column(name = "tax_cents")
    @Builder.Default
    private Long taxCents = 0L;

    @Column(name = "discount_cents")
    @Builder.Default
    private Long discountCents = 0L;

    @Column(name = "total_cents", nullable = false)
    @Builder.Default
    private Long totalCents = 0L;

    @Column(length = 3)
    @Builder.Default
    private String currency = "USD";

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "paid_at")
    private OffsetDateTime paidAt;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = Map.of();
}
