package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.Invoice;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    Page<Invoice> findByOrganizationId(UUID orgId, Pageable pageable);
    Page<Invoice> findByOrganizationIdAndStatus(UUID orgId, String status, Pageable pageable);
    long countByOrganizationIdAndStatus(UUID orgId, String status);
}
