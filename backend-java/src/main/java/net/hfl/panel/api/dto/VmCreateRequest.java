package net.hfl.panel.api.dto;

import java.util.UUID;

public record VmCreateRequest(
    String name,
    String hostname,
    String osType,
    String osVersion,
    int cpuCores,
    int memoryMb,
    int diskGb,
    String diskFormat,
    UUID nodeId,
    String isoPath,
    String bootOrder
) {}
