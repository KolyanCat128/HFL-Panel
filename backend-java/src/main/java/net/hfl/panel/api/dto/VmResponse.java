package net.hfl.panel.api.dto;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

public record VmResponse(
    UUID id,
    String name,
    String hostname,
    String status,
    String osType,
    String osVersion,
    int cpuCores,
    int memoryMb,
    int diskGb,
    String diskFormat,
    String ipAddress,
    String ipv6Address,
    UUID nodeId,
    String nodeName,
    UUID organizationId,
    Integer vncPort,
    Map<String, Object> metadata,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt
) {}
