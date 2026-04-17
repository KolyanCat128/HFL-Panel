package net.hfl.panel.service;

import net.hfl.panel.domain.entity.BillingPlan;
import net.hfl.panel.domain.entity.Invoice;
import net.hfl.panel.domain.entity.Subscription;
import net.hfl.panel.domain.repository.BillingPlanRepository;
import net.hfl.panel.domain.repository.InvoiceRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class BillingService {

    private final BillingPlanRepository planRepository;
    private final InvoiceRepository invoiceRepository;
    private final AuditService auditService;
    private final AtomicLong invoiceCounter = new AtomicLong(10000);

    public BillingService(BillingPlanRepository planRepository,
                          InvoiceRepository invoiceRepository,
                          AuditService auditService) {
        this.planRepository = planRepository;
        this.invoiceRepository = invoiceRepository;
        this.auditService = auditService;
    }

    public List<BillingPlan> getPublicPlans() {
        return planRepository.findByIsPublicOrderBySortOrderAsc(true);
    }

    @Transactional
    public BillingPlan createPlan(BillingPlan plan, UUID userId) {
        plan = planRepository.save(plan);
        auditService.log(userId, "billing.plan.create", "billing_plan",
                plan.getId().toString(), null, null);
        return plan;
    }

    @Transactional
    public Invoice createInvoice(UUID organizationId, long totalCents, String currency, UUID userId) {
        Invoice invoice = Invoice.builder()
                .number("INV-" + invoiceCounter.incrementAndGet())
                .totalCents(totalCents)
                .subtotalCents(totalCents)
                .currency(currency != null ? currency : "USD")
                .status("PENDING")
                .build();

        invoice = invoiceRepository.save(invoice);
        auditService.log(userId, "billing.invoice.create", "invoice",
                invoice.getId().toString(), null, null);
        return invoice;
    }

    @Transactional
    public Invoice markInvoicePaid(UUID invoiceId, UUID userId) {
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found"));

        invoice.setStatus("PAID");
        invoice.setPaidAt(OffsetDateTime.now());
        invoice = invoiceRepository.save(invoice);

        auditService.log(userId, "billing.invoice.paid", "invoice",
                invoiceId.toString(), null, null);
        return invoice;
    }

    public Page<Invoice> getInvoices(UUID organizationId, Pageable pageable) {
        return invoiceRepository.findByOrganizationId(organizationId, pageable);
    }
}
