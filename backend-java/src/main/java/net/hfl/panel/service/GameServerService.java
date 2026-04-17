package net.hfl.panel.service;

import net.hfl.panel.api.dto.*;
import net.hfl.panel.domain.entity.GameServer;
import net.hfl.panel.domain.entity.HypervisorNode;
import net.hfl.panel.domain.repository.GameServerRepository;
import net.hfl.panel.domain.repository.HypervisorNodeRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

@Service
public class GameServerService {

    private static final Logger log = LoggerFactory.getLogger(GameServerService.class);

    private final GameServerRepository gsRepository;
    private final HypervisorNodeRepository nodeRepository;
    private final RabbitTemplate rabbitTemplate;
    private final AuditService auditService;

    public GameServerService(GameServerRepository gsRepository,
                              HypervisorNodeRepository nodeRepository,
                              RabbitTemplate rabbitTemplate,
                              AuditService auditService) {
        this.gsRepository = gsRepository;
        this.nodeRepository = nodeRepository;
        this.rabbitTemplate = rabbitTemplate;
        this.auditService = auditService;
    }

    @Transactional
    public GameServerResponse createServer(GameServerCreateRequest request, UUID organizationId, UUID userId) {
        HypervisorNode node;
        if (request.nodeId() != null) {
            node = nodeRepository.findById(request.nodeId())
                    .orElseThrow(() -> new IllegalArgumentException("Node not found"));
        } else {
            node = nodeRepository.findLeastLoadedNodes().stream()
                    .findFirst()
                    .orElseThrow(() -> new IllegalStateException("No available nodes"));
        }

        GameServer gs = GameServer.builder()
                .name(request.name())
                .game(request.game() != null ? request.game() : "cs2")
                .node(node)
                .slots(request.slots() > 0 ? request.slots() : 12)
                .currentMap(request.currentMap() != null ? request.currentMap() : "de_dust2")
                .gameMode(request.gameMode() != null ? request.gameMode() : "competitive")
                .tickrate(request.tickrate() > 0 ? request.tickrate() : 128)
                .tvEnabled(request.tvEnabled())
                .rconPassword(request.rconPassword())
                .workshopCollectionId(request.workshopCollectionId())
                .serverCfg(request.serverCfg())
                .status(GameServer.ServerStatus.INSTALLING)
                .steamcmdPath("/opt/steamcmd/steamcmd.sh")
                .installDir("/opt/hfl/gameservers/" + UUID.randomUUID())
                .build();

        gs = gsRepository.save(gs);

        // Queue SteamCMD installation job
        rabbitTemplate.convertAndSend("hfl.gameserver", "install", Map.of(
                "serverId", gs.getId().toString(),
                "game", gs.getGame(),
                "installDir", gs.getInstallDir(),
                "nodeId", node.getId().toString()
        ));

        auditService.log(userId, "gameserver.create", "game_server", gs.getId().toString(), null, null);
        return toResponse(gs);
    }

    public Page<GameServerResponse> listServers(UUID organizationId, Pageable pageable) {
        return gsRepository.findByOrganizationId(organizationId, pageable)
                .map(this::toResponse);
    }

    public GameServerResponse getServer(UUID serverId) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));
        return toResponse(gs);
    }

    @Transactional
    public GameServerResponse startServer(UUID serverId, UUID userId) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));

        if (gs.getStatus() != GameServer.ServerStatus.STOPPED) {
            throw new IllegalStateException("Server must be stopped to start");
        }

        gs.setStatus(GameServer.ServerStatus.STARTING);
        gs = gsRepository.save(gs);

        rabbitTemplate.convertAndSend("hfl.gameserver", "start", Map.of(
                "serverId", gs.getId().toString(),
                "nodeId", gs.getNode().getId().toString()
        ));

        auditService.log(userId, "gameserver.start", "game_server", serverId.toString(), null, null);
        return toResponse(gs);
    }

    @Transactional
    public GameServerResponse stopServer(UUID serverId, UUID userId) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));

        gs.setStatus(GameServer.ServerStatus.STOPPING);
        gs = gsRepository.save(gs);

        rabbitTemplate.convertAndSend("hfl.gameserver", "stop", Map.of(
                "serverId", gs.getId().toString(),
                "nodeId", gs.getNode().getId().toString()
        ));

        auditService.log(userId, "gameserver.stop", "game_server", serverId.toString(), null, null);
        return toResponse(gs);
    }

    @Transactional
    public GameServerResponse restartServer(UUID serverId, UUID userId) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));

        gs.setStatus(GameServer.ServerStatus.RESTARTING);
        gs = gsRepository.save(gs);

        rabbitTemplate.convertAndSend("hfl.gameserver", "restart", Map.of(
                "serverId", gs.getId().toString(),
                "nodeId", gs.getNode().getId().toString()
        ));

        auditService.log(userId, "gameserver.restart", "game_server", serverId.toString(), null, null);
        return toResponse(gs);
    }

    @Transactional
    public GameServerResponse updateServer(UUID serverId, UUID userId) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));

        gs.setStatus(GameServer.ServerStatus.UPDATING);
        gs = gsRepository.save(gs);

        rabbitTemplate.convertAndSend("hfl.gameserver", "update", Map.of(
                "serverId", gs.getId().toString(),
                "game", gs.getGame(),
                "installDir", gs.getInstallDir(),
                "nodeId", gs.getNode().getId().toString()
        ));

        auditService.log(userId, "gameserver.update", "game_server", serverId.toString(), null, null);
        return toResponse(gs);
    }

    public String sendRconCommand(UUID serverId, String command) {
        GameServer gs = gsRepository.findById(serverId)
                .orElseThrow(() -> new IllegalArgumentException("Server not found"));

        if (gs.getStatus() != GameServer.ServerStatus.RUNNING) {
            throw new IllegalStateException("Server must be running for RCON");
        }

        // TODO: Send RCON command via Source RCON protocol
        log.info("RCON command to {} ({}:{}): {}", gs.getName(), gs.getIpAddress(), gs.getPort(), command);
        return "Command sent: " + command;
    }

    private GameServerResponse toResponse(GameServer gs) {
        return new GameServerResponse(
                gs.getId(),
                gs.getName(),
                gs.getGame(),
                gs.getStatus().name(),
                gs.getIpAddress(),
                gs.getPort(),
                gs.getSlots(),
                gs.getCurrentPlayers(),
                gs.getCurrentMap(),
                gs.getGameMode(),
                gs.getTickrate(),
                gs.getTvEnabled(),
                gs.getTvPort(),
                gs.getNode() != null ? gs.getNode().getId() : null,
                gs.getNode() != null ? gs.getNode().getName() : null,
                gs.getOrganization() != null ? gs.getOrganization().getId() : null,
                gs.getAutoUpdate(),
                gs.getCreatedAt(),
                gs.getUpdatedAt()
        );
    }
}
