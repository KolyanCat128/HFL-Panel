package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.BillingPlan;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BillingPlanRepository extends JpaRepository<BillingPlan, UUID> {
    Optional<BillingPlan> findBySlug(String slug);
    List<BillingPlan> findByIsPublicOrderBySortOrderAsc(Boolean isPublic);
}
