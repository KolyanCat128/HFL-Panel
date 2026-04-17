package net.hfl.panel.domain.repository;

import net.hfl.panel.domain.entity.GameServer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface GameServerRepository extends JpaRepository<GameServer, UUID> {
    Page<GameServer> findByOrganizationId(UUID orgId, Pageable pageable);
    Page<GameServer> findByGame(String game, Pageable pageable);
    List<GameServer> findByNodeId(UUID nodeId);
    List<GameServer> findByStatus(GameServer.ServerStatus status);
    long countByOrganizationId(UUID orgId);
    long countByNodeId(UUID nodeId);
}
