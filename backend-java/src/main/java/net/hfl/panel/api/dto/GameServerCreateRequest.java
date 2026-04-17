package net.hfl.panel.api.dto;

import java.util.UUID;

public record GameServerCreateRequest(
    String name,
    String game,
    UUID nodeId,
    int slots,
    String currentMap,
    String gameMode,
    int tickrate,
    boolean tvEnabled,
    String rconPassword,
    String workshopCollectionId,
    String serverCfg
) {}
