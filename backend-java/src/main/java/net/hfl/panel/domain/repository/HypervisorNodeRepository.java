package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.HypervisorNode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface HypervisorNodeRepository extends JpaRepository<HypervisorNode, UUID> {
    Optional<HypervisorNode> findByHostname(String hostname);
    List<HypervisorNode> findByStatus(HypervisorNode.NodeStatus status);

    @Query("SELECT n FROM HypervisorNode n WHERE n.status = 'ONLINE' ORDER BY (n.cpuUsed * 1.0 / NULLIF(n.cpuTotal, 0)) ASC")
    List<HypervisorNode> findLeastLoadedNodes();
}
