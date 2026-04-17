package net.hfl.panel.domain.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.Map;

@Entity
@Table(name = "game_servers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GameServer extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organization_id")
    private Organization organization;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "node_id")
    private HypervisorNode node;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 32)
    @Builder.Default
    private String game = "cs2";

    @Enumerated(EnumType.STRING)
    @Column(length = 32)
    @Builder.Default
    private ServerStatus status = ServerStatus.STOPPED;

    @Column(name = "ip_address")
    private String ipAddress;

    @Column
    @Builder.Default
    private Integer port = 27015;

    @Column(name = "rcon_password", length = 128)
    private String rconPassword;

    @Column
    @Builder.Default
    private Integer slots = 12;

    @Column(name = "current_players")
    @Builder.Default
    private Integer currentPlayers = 0;

    @Column(name = "current_map", length = 128)
    @Builder.Default
    private String currentMap = "de_dust2";

    @Column(name = "map_group", length = 128)
    private String mapGroup;

    @Column(name = "game_mode", length = 32)
    @Builder.Default
    private String gameMode = "competitive";

    @Column
    @Builder.Default
    private Integer tickrate = 128;

    @Column(name = "tv_enabled")
    @Builder.Default
    private Boolean tvEnabled = true;

    @Column(name = "tv_port")
    private Integer tvPort;

    @Column(name = "workshop_collection_id", length = 64)
    private String workshopCollectionId;

    @Column(name = "server_cfg", columnDefinition = "TEXT")
    private String serverCfg;

    @Column(name = "steamcmd_path", length = 512)
    private String steamcmdPath;

    @Column(name = "install_dir", length = 512)
    private String installDir;

    @Column(name = "auto_update")
    @Builder.Default
    private Boolean autoUpdate = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> metadata = Map.of();

    public enum ServerStatus {
        INSTALLING, STOPPED, STARTING, RUNNING, STOPPING,
        UPDATING, RESTARTING, ERROR, CRASHED
    }
}
