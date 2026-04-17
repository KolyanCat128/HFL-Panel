-- HFL Panel Database Schema
-- V1__init.sql

-- ==================== EXTENSIONS ====================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "citext";

-- ==================== ORGANIZATIONS ====================
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    logo_url VARCHAR(512),
    plan_id UUID,
    tenant_isolated BOOLEAN DEFAULT FALSE,
    max_members INTEGER DEFAULT 50,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_organizations_slug ON organizations(slug);

-- ==================== USERS ====================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(64) NOT NULL UNIQUE,
    email CITEXT NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(128),
    last_name VARCHAR(128),
    avatar_url VARCHAR(512),
    phone VARCHAR(32),
    locale VARCHAR(10) DEFAULT 'en',
    timezone VARCHAR(64) DEFAULT 'UTC',
    role VARCHAR(32) NOT NULL DEFAULT 'USER',
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    email_verified BOOLEAN DEFAULT FALSE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    two_factor_method VARCHAR(32),
    webauthn_credentials JSONB DEFAULT '[]',
    backup_codes TEXT[],
    ldap_dn VARCHAR(512),
    last_login_at TIMESTAMP WITH TIME ZONE,
    last_login_ip INET,
    failed_login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_status ON users(status);

-- ==================== TEAMS ====================
CREATE TABLE teams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(organization_id, name)
);

CREATE TABLE team_members (
    team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(32) DEFAULT 'MEMBER',
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (team_id, user_id)
);

-- ==================== RBAC ====================
CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(128) NOT NULL UNIQUE,
    description TEXT,
    module VARCHAR(64) NOT NULL,
    action VARCHAR(64) NOT NULL,
    resource VARCHAR(64) NOT NULL
);

CREATE TABLE role_permissions (
    role VARCHAR(32) NOT NULL,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role, permission_id)
);

-- ==================== SESSIONS ====================
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    refresh_token_hash VARCHAR(255) NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_user ON user_sessions(user_id);
CREATE INDEX idx_sessions_expires ON user_sessions(expires_at);

-- ==================== AUDIT LOG ====================
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    action VARCHAR(128) NOT NULL,
    resource_type VARCHAR(64),
    resource_id VARCHAR(255),
    details JSONB DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_org ON audit_logs(organization_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- ==================== BILLING ====================
CREATE TABLE billing_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(128) NOT NULL,
    slug VARCHAR(128) NOT NULL UNIQUE,
    description TEXT,
    type VARCHAR(32) NOT NULL DEFAULT 'SUBSCRIPTION',
    billing_period VARCHAR(32) DEFAULT 'MONTHLY',
    price_cents BIGINT NOT NULL DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'USD',
    features JSONB DEFAULT '{}',
    limits JSONB DEFAULT '{}',
    is_public BOOLEAN DEFAULT TRUE,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id UUID NOT NULL REFERENCES billing_plans(id),
    status VARCHAR(32) DEFAULT 'ACTIVE',
    current_period_start TIMESTAMP WITH TIME ZONE,
    current_period_end TIMESTAMP WITH TIME ZONE,
    cancel_at TIMESTAMP WITH TIME ZONE,
    canceled_at TIMESTAMP WITH TIME ZONE,
    stripe_subscription_id VARCHAR(255),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES subscriptions(id),
    number VARCHAR(64) NOT NULL UNIQUE,
    status VARCHAR(32) DEFAULT 'DRAFT',
    subtotal_cents BIGINT DEFAULT 0,
    tax_cents BIGINT DEFAULT 0,
    discount_cents BIGINT DEFAULT 0,
    total_cents BIGINT NOT NULL DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'USD',
    due_date DATE,
    paid_at TIMESTAMP WITH TIME ZONE,
    line_items JSONB DEFAULT '[]',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_invoices_org ON invoices(organization_id);
CREATE INDEX idx_invoices_status ON invoices(status);

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID REFERENCES invoices(id),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    amount_cents BIGINT NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    method VARCHAR(32) NOT NULL,
    provider VARCHAR(32) NOT NULL,
    provider_payment_id VARCHAR(255),
    status VARCHAR(32) DEFAULT 'PENDING',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== HYPERVISOR NODES ====================
CREATE TABLE hypervisor_nodes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(128) NOT NULL,
    hostname VARCHAR(255) NOT NULL,
    ip_address INET NOT NULL,
    port INTEGER DEFAULT 4443,
    status VARCHAR(32) DEFAULT 'OFFLINE',
    node_type VARCHAR(32) DEFAULT 'COMPUTE',
    cpu_total INTEGER DEFAULT 0,
    cpu_used INTEGER DEFAULT 0,
    memory_total_mb BIGINT DEFAULT 0,
    memory_used_mb BIGINT DEFAULT 0,
    disk_total_gb BIGINT DEFAULT 0,
    disk_used_gb BIGINT DEFAULT 0,
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    last_heartbeat_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_nodes_status ON hypervisor_nodes(status);

-- ==================== VIRTUAL MACHINES ====================
CREATE TABLE virtual_machines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    node_id UUID REFERENCES hypervisor_nodes(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    hostname VARCHAR(255),
    status VARCHAR(32) DEFAULT 'STOPPED',
    os_type VARCHAR(64),
    os_version VARCHAR(64),
    cpu_cores INTEGER DEFAULT 1,
    memory_mb INTEGER DEFAULT 1024,
    disk_gb INTEGER DEFAULT 20,
    disk_format VARCHAR(16) DEFAULT 'qcow2',
    ip_address INET,
    ipv6_address INET,
    mac_address MACADDR,
    vnc_port INTEGER,
    vnc_password VARCHAR(64),
    boot_order VARCHAR(32) DEFAULT 'hd,cdrom',
    iso_path VARCHAR(512),
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_vms_org ON virtual_machines(organization_id);
CREATE INDEX idx_vms_node ON virtual_machines(node_id);
CREATE INDEX idx_vms_status ON virtual_machines(status);

CREATE TABLE vm_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vm_id UUID NOT NULL REFERENCES virtual_machines(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    size_bytes BIGINT DEFAULT 0,
    parent_snapshot_id UUID REFERENCES vm_snapshots(id),
    status VARCHAR(32) DEFAULT 'CREATING',
    backend VARCHAR(32) DEFAULT 'qcow2',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== NETWORK ====================
CREATE TABLE networks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(32) DEFAULT 'VXLAN',
    vni INTEGER,
    subnet CIDR NOT NULL,
    gateway INET,
    dns_servers INET[] DEFAULT '{}',
    dhcp_enabled BOOLEAN DEFAULT TRUE,
    dhcp_range_start INET,
    dhcp_range_end INET,
    vlan_id INTEGER,
    mtu INTEGER DEFAULT 1500,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE ip_addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    network_id UUID NOT NULL REFERENCES networks(id) ON DELETE CASCADE,
    address INET NOT NULL,
    type VARCHAR(16) DEFAULT 'IPv4',
    status VARCHAR(32) DEFAULT 'AVAILABLE',
    assigned_to_type VARCHAR(64),
    assigned_to_id UUID,
    mac_address MACADDR,
    hostname VARCHAR(255),
    reverse_dns VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(network_id, address)
);

-- ==================== FIREWALL ====================
CREATE TABLE firewall_policies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    default_action VARCHAR(16) DEFAULT 'DROP',
    priority INTEGER DEFAULT 100,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE firewall_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    policy_id UUID NOT NULL REFERENCES firewall_policies(id) ON DELETE CASCADE,
    name VARCHAR(255),
    action VARCHAR(16) NOT NULL DEFAULT 'ALLOW',
    direction VARCHAR(16) NOT NULL DEFAULT 'INBOUND',
    protocol VARCHAR(16) DEFAULT 'TCP',
    source_addresses TEXT[],
    source_ports TEXT[],
    destination_addresses TEXT[],
    destination_ports TEXT[],
    geo_countries TEXT[],
    application VARCHAR(128),
    log_enabled BOOLEAN DEFAULT FALSE,
    priority INTEGER DEFAULT 100,
    enabled BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_fw_rules_policy ON firewall_rules(policy_id);

-- ==================== CS2 / GAME SERVERS ====================
CREATE TABLE game_servers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
    node_id UUID REFERENCES hypervisor_nodes(id),
    name VARCHAR(255) NOT NULL,
    game VARCHAR(32) NOT NULL DEFAULT 'cs2',
    status VARCHAR(32) DEFAULT 'STOPPED',
    ip_address INET,
    port INTEGER DEFAULT 27015,
    rcon_password VARCHAR(128),
    slots INTEGER DEFAULT 12,
    current_players INTEGER DEFAULT 0,
    current_map VARCHAR(128) DEFAULT 'de_dust2',
    map_group VARCHAR(128),
    game_mode VARCHAR(32) DEFAULT 'competitive',
    tickrate INTEGER DEFAULT 128,
    tv_enabled BOOLEAN DEFAULT TRUE,
    tv_port INTEGER,
    workshop_collection_id VARCHAR(64),
    server_cfg TEXT,
    plugins JSONB DEFAULT '[]',
    tags TEXT[] DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    steamcmd_path VARCHAR(512),
    install_dir VARCHAR(512),
    auto_update BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_gs_org ON game_servers(organization_id);
CREATE INDEX idx_gs_status ON game_servers(status);
CREATE INDEX idx_gs_game ON game_servers(game);

CREATE TABLE game_server_stats (
    id BIGSERIAL PRIMARY KEY,
    server_id UUID NOT NULL REFERENCES game_servers(id) ON DELETE CASCADE,
    players_online INTEGER DEFAULT 0,
    cpu_usage REAL DEFAULT 0,
    memory_usage_mb INTEGER DEFAULT 0,
    tick_rate REAL DEFAULT 0,
    var_rate REAL DEFAULT 0,
    sv_rate REAL DEFAULT 0,
    uptime_seconds BIGINT DEFAULT 0,
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_gs_stats_server ON game_server_stats(server_id);
CREATE INDEX idx_gs_stats_time ON game_server_stats(recorded_at);

-- ==================== MATCHES ====================
CREATE TABLE matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    server_id UUID REFERENCES game_servers(id),
    type VARCHAR(32) NOT NULL DEFAULT 'COMPETITIVE',
    status VARCHAR(32) DEFAULT 'WARMUP',
    map VARCHAR(128) NOT NULL,
    team1_name VARCHAR(128) DEFAULT 'Team 1',
    team2_name VARCHAR(128) DEFAULT 'Team 2',
    team1_score INTEGER DEFAULT 0,
    team2_score INTEGER DEFAULT 0,
    max_rounds INTEGER DEFAULT 24,
    overtime_enabled BOOLEAN DEFAULT TRUE,
    demo_path VARCHAR(512),
    demo_url VARCHAR(512),
    started_at TIMESTAMP WITH TIME ZONE,
    ended_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE match_players (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_id UUID NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id),
    steam_id VARCHAR(32),
    player_name VARCHAR(64),
    team INTEGER DEFAULT 0,
    kills INTEGER DEFAULT 0,
    deaths INTEGER DEFAULT 0,
    assists INTEGER DEFAULT 0,
    headshots INTEGER DEFAULT 0,
    damage INTEGER DEFAULT 0,
    adr REAL DEFAULT 0,
    rating REAL DEFAULT 0,
    mvps INTEGER DEFAULT 0,
    score INTEGER DEFAULT 0,
    hltv_rating REAL DEFAULT 0,
    flash_assists INTEGER DEFAULT 0,
    enemy_flashes INTEGER DEFAULT 0,
    utility_damage INTEGER DEFAULT 0,
    first_kills INTEGER DEFAULT 0,
    first_deaths INTEGER DEFAULT 0,
    clutch_wins INTEGER DEFAULT 0,
    stats_json JSONB DEFAULT '{}'
);

CREATE INDEX idx_mp_match ON match_players(match_id);
CREATE INDEX idx_mp_steam ON match_players(steam_id);

-- ==================== ELO / RANKING ====================
CREATE TABLE player_ratings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id),
    steam_id VARCHAR(32),
    game VARCHAR(32) DEFAULT 'cs2',
    elo INTEGER DEFAULT 1000,
    glicko2_rating REAL DEFAULT 1500,
    glicko2_rd REAL DEFAULT 350,
    glicko2_vol REAL DEFAULT 0.06,
    rank_tier VARCHAR(32) DEFAULT 'UNRANKED',
    wins INTEGER DEFAULT 0,
    losses INTEGER DEFAULT 0,
    draws INTEGER DEFAULT 0,
    streak INTEGER DEFAULT 0,
    peak_elo INTEGER DEFAULT 1000,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(steam_id, game)
);

-- ==================== TOURNAMENTS ====================
CREATE TABLE tournaments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    format VARCHAR(32) DEFAULT 'SINGLE_ELIMINATION',
    status VARCHAR(32) DEFAULT 'REGISTRATION',
    game VARCHAR(32) DEFAULT 'cs2',
    max_teams INTEGER DEFAULT 16,
    team_size INTEGER DEFAULT 5,
    prize_pool TEXT,
    rules TEXT,
    registration_open_at TIMESTAMP WITH TIME ZONE,
    registration_close_at TIMESTAMP WITH TIME ZONE,
    starts_at TIMESTAMP WITH TIME ZONE,
    ends_at TIMESTAMP WITH TIME ZONE,
    bracket JSONB DEFAULT '{}',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== SKINS ====================
CREATE TABLE skins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    weapon VARCHAR(64) NOT NULL,
    category VARCHAR(32) DEFAULT 'WEAPON',
    rarity VARCHAR(32) DEFAULT 'COMMON',
    image_url VARCHAR(512),
    model_url VARCHAR(512),
    workshop_id VARCHAR(64),
    author_id UUID REFERENCES users(id),
    status VARCHAR(32) DEFAULT 'PENDING',
    price_cents BIGINT DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE user_skins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    skin_id UUID NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
    acquired_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    equipped BOOLEAN DEFAULT FALSE
);

-- ==================== PLUGINS ====================
CREATE TABLE plugins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    version VARCHAR(32) NOT NULL,
    description TEXT,
    author_id UUID REFERENCES users(id),
    runtime VARCHAR(32) DEFAULT 'JAVA',
    category VARCHAR(64),
    download_url VARCHAR(512),
    file_hash VARCHAR(128),
    config_schema JSONB DEFAULT '{}',
    status VARCHAR(32) DEFAULT 'PENDING',
    downloads INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== MONITORING ====================
CREATE TABLE monitoring_targets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(32) NOT NULL,
    target_id UUID,
    check_type VARCHAR(32) DEFAULT 'PING',
    check_interval_seconds INTEGER DEFAULT 60,
    timeout_seconds INTEGER DEFAULT 10,
    config JSONB DEFAULT '{}',
    status VARCHAR(32) DEFAULT 'ACTIVE',
    last_check_at TIMESTAMP WITH TIME ZONE,
    last_status VARCHAR(32),
    uptime_percent REAL DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE alert_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    target_type VARCHAR(32),
    condition_type VARCHAR(32) NOT NULL,
    condition_config JSONB NOT NULL,
    severity VARCHAR(16) DEFAULT 'WARNING',
    notification_channels TEXT[] DEFAULT '{}',
    cooldown_minutes INTEGER DEFAULT 15,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    rule_id UUID REFERENCES alert_rules(id),
    organization_id UUID REFERENCES organizations(id),
    status VARCHAR(32) DEFAULT 'FIRING',
    severity VARCHAR(16) DEFAULT 'WARNING',
    title VARCHAR(255) NOT NULL,
    message TEXT,
    target_type VARCHAR(32),
    target_id UUID,
    resolved_at TIMESTAMP WITH TIME ZONE,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    acknowledged_by UUID REFERENCES users(id),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_alerts_status ON alerts(status);
CREATE INDEX idx_alerts_org ON alerts(organization_id);

-- ==================== NOTIFICATIONS ====================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(64) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    data JSONB DEFAULT '{}',
    read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_read ON notifications(user_id, read);

-- ==================== VISUAL BUILDER ====================
CREATE TABLE builder_flows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    user_id UUID REFERENCES users(id),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    flow_data JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}',
    version INTEGER DEFAULT 1,
    status VARCHAR(32) DEFAULT 'DRAFT',
    last_executed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== WEBHOOKS ====================
CREATE TABLE webhooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    url VARCHAR(512) NOT NULL,
    secret VARCHAR(255) NOT NULL,
    events TEXT[] NOT NULL DEFAULT '{}',
    enabled BOOLEAN DEFAULT TRUE,
    last_delivery_at TIMESTAMP WITH TIME ZONE,
    last_status INTEGER,
    failure_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE webhook_deliveries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    webhook_id UUID NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE,
    event VARCHAR(128) NOT NULL,
    payload JSONB NOT NULL,
    response_status INTEGER,
    response_body TEXT,
    duration_ms INTEGER,
    success BOOLEAN DEFAULT FALSE,
    attempt INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== DNS ====================
CREATE TABLE dns_zones (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(16) DEFAULT 'MASTER',
    soa_serial BIGINT DEFAULT 1,
    soa_refresh INTEGER DEFAULT 3600,
    soa_retry INTEGER DEFAULT 900,
    soa_expire INTEGER DEFAULT 604800,
    soa_minimum INTEGER DEFAULT 86400,
    status VARCHAR(32) DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE dns_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    zone_id UUID NOT NULL REFERENCES dns_zones(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(16) NOT NULL,
    content TEXT NOT NULL,
    ttl INTEGER DEFAULT 3600,
    priority INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== INITIAL DATA ====================
INSERT INTO permissions (id, name, description, module, action, resource) VALUES
    (uuid_generate_v4(), 'admin.all', 'Full admin access', 'admin', '*', '*'),
    (uuid_generate_v4(), 'vm.create', 'Create VMs', 'vm', 'create', 'virtual_machine'),
    (uuid_generate_v4(), 'vm.read', 'View VMs', 'vm', 'read', 'virtual_machine'),
    (uuid_generate_v4(), 'vm.update', 'Update VMs', 'vm', 'update', 'virtual_machine'),
    (uuid_generate_v4(), 'vm.delete', 'Delete VMs', 'vm', 'delete', 'virtual_machine'),
    (uuid_generate_v4(), 'vm.console', 'Access VM console', 'vm', 'console', 'virtual_machine'),
    (uuid_generate_v4(), 'gs.create', 'Create game servers', 'gameserver', 'create', 'game_server'),
    (uuid_generate_v4(), 'gs.read', 'View game servers', 'gameserver', 'read', 'game_server'),
    (uuid_generate_v4(), 'gs.manage', 'Manage game servers', 'gameserver', 'manage', 'game_server'),
    (uuid_generate_v4(), 'gs.console', 'Access server RCON', 'gameserver', 'console', 'game_server'),
    (uuid_generate_v4(), 'billing.manage', 'Manage billing', 'billing', 'manage', 'billing'),
    (uuid_generate_v4(), 'billing.view', 'View billing', 'billing', 'view', 'billing'),
    (uuid_generate_v4(), 'firewall.manage', 'Manage firewall', 'firewall', 'manage', 'firewall'),
    (uuid_generate_v4(), 'monitoring.view', 'View monitoring', 'monitoring', 'view', 'monitoring'),
    (uuid_generate_v4(), 'monitoring.manage', 'Manage monitoring', 'monitoring', 'manage', 'monitoring'),
    (uuid_generate_v4(), 'network.manage', 'Manage networks', 'network', 'manage', 'network'),
    (uuid_generate_v4(), 'dns.manage', 'Manage DNS', 'dns', 'manage', 'dns'),
    (uuid_generate_v4(), 'user.manage', 'Manage users', 'user', 'manage', 'user'),
    (uuid_generate_v4(), 'plugin.manage', 'Manage plugins', 'plugin', 'manage', 'plugin'),
    (uuid_generate_v4(), 'builder.use', 'Use visual builder', 'builder', 'use', 'builder');
