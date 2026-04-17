package net.hfl.panel.api.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record GameServerResponse(
    UUID id,
    String name,
    String game,
    String status,
    String ipAddress,
    int port,
    int slots,
    int currentPlayers,
    String currentMap,
    String gameMode,
    int tickrate,
    boolean tvEnabled,
    Integer tvPort,
    UUID nodeId,
    String nodeName,
    UUID organizationId,
    boolean autoUpdate,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt
) {}
