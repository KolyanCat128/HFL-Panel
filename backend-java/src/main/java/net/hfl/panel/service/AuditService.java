package net.hfl.panel.service;

import jakarta.persistence.*;
import lombok.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@Service
public class AuditService {

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional
    public void log(UUID userId, String action, String resourceType, String resourceId,
                    String ipAddress, String userAgent) {
        log(userId, null, action, resourceType, resourceId, Map.of(), ipAddress, userAgent);
    }

    @Transactional
    public void log(UUID userId, UUID organizationId, String action, String resourceType,
                    String resourceId, Map<String, Object> details, String ipAddress, String userAgent) {
        entityManager.createNativeQuery("""
            INSERT INTO audit_logs (user_id, organization_id, action, resource_type, resource_id, details, ip_address, user_agent, created_at)
            VALUES (:userId, :orgId, :action, :resourceType, :resourceId, CAST(:details AS jsonb), CAST(:ip AS inet), :ua, NOW())
            """)
                .setParameter("userId", userId)
                .setParameter("orgId", organizationId)
                .setParameter("action", action)
                .setParameter("resourceType", resourceType)
                .setParameter("resourceId", resourceId)
                .setParameter("details", "{}") // simplified; use Jackson in real impl
                .setParameter("ip", ipAddress)
                .setParameter("ua", userAgent)
                .executeUpdate();
    }
}
