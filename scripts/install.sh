#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════════
#  HFL Panel — All-in-One Installer
#  Supports: Ubuntu 22.04/24.04, Debian 12, RHEL 9, Rocky 9
# ═══════════════════════════════════════════════════════════════

HFL_VERSION="${HFL_VERSION:-1.0.0}"
HFL_INSTALL_DIR="${HFL_INSTALL_DIR:-/opt/hfl}"
HFL_DATA_DIR="${HFL_DATA_DIR:-/var/lib/hfl}"
HFL_LOG_DIR="${HFL_LOG_DIR:-/var/log/hfl}"
HFL_USER="hfl"
HFL_GROUP="hfl"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'
BOLD='\033[1m'

log()   { echo -e "${GREEN}[HFL]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
error() { echo -e "${RED}[ERROR]${NC} $*" >&2; }
fatal() { error "$@"; exit 1; }

banner() {
    echo -e "${GREEN}"
    cat <<'EOF'
    ╔═══════════════════════════════════════════════════╗
    ║                                                   ║
    ║   ██╗  ██╗███████╗██╗         ██████╗  █████╗    ║
    ║   ██║  ██║██╔════╝██║         ██╔══██╗██╔══██╗   ║
    ║   ███████║█████╗  ██║         ██████╔╝███████║   ║
    ║   ██╔══██║██╔══╝  ██║         ██╔═══╝ ██╔══██║   ║
    ║   ██║  ██║██║     ███████╗    ██║     ██║  ██║   ║
    ║   ╚═╝  ╚═╝╚═╝     ╚══════╝    ╚═╝     ╚═╝  ╚═╝   ║
    ║                                                   ║
    ║        Hyper Fabric Layer Panel v1.0.0            ║
    ║        All-in-One Installer                       ║
    ╚═══════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
}

# ── Pre-flight checks ────────────────────────────────────────

preflight() {
    if [[ $EUID -ne 0 ]]; then
        fatal "This installer must be run as root"
    fi

    if ! command -v curl &>/dev/null; then
        fatal "curl is required. Install it first."
    fi

    # Detect OS
    if [[ -f /etc/os-release ]]; then
        . /etc/os-release
        OS_ID="${ID}"
        OS_VERSION="${VERSION_ID}"
    else
        fatal "Cannot detect OS. /etc/os-release not found."
    fi

    log "Detected OS: ${OS_ID} ${OS_VERSION}"

    case "${OS_ID}" in
        ubuntu)
            [[ "${OS_VERSION}" == "22.04" || "${OS_VERSION}" == "24.04" ]] || warn "Untested Ubuntu version: ${OS_VERSION}"
            PKG_MGR="apt"
            ;;
        debian)
            [[ "${OS_VERSION}" == "12" ]] || warn "Untested Debian version: ${OS_VERSION}"
            PKG_MGR="apt"
            ;;
        rocky|rhel|centos|almalinux)
            PKG_MGR="dnf"
            ;;
        *)
            fatal "Unsupported OS: ${OS_ID}"
            ;;
    esac

    # Check minimum resources
    local mem_mb
    mem_mb=$(free -m | awk '/^Mem:/{print $2}')
    if [[ ${mem_mb} -lt 4096 ]]; then
        warn "Minimum 4GB RAM recommended. Detected: ${mem_mb}MB"
    fi

    local cpu_cores
    cpu_cores=$(nproc)
    if [[ ${cpu_cores} -lt 2 ]]; then
        warn "Minimum 2 CPU cores recommended. Detected: ${cpu_cores}"
    fi

    log "Pre-flight checks passed"
}

# ── Install system packages ──────────────────────────────────

install_packages() {
    log "Installing system packages..."

    if [[ "${PKG_MGR}" == "apt" ]]; then
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -qq
        apt-get install -y -qq \
            ca-certificates curl gnupg lsb-release \
            unzip wget git jq \
            software-properties-common apt-transport-https
    elif [[ "${PKG_MGR}" == "dnf" ]]; then
        dnf install -y -q \
            ca-certificates curl gnupg \
            unzip wget git jq
    fi
}

# ── Install Docker ───────────────────────────────────────────

install_docker() {
    if command -v docker &>/dev/null; then
        log "Docker already installed: $(docker --version)"
        return
    fi

    log "Installing Docker..."
    curl -fsSL https://get.docker.com | sh

    systemctl enable --now docker
    log "Docker installed: $(docker --version)"
}

install_docker_compose() {
    if command -v docker compose &>/dev/null; then
        log "Docker Compose already available"
        return
    fi

    log "Installing Docker Compose plugin..."
    if [[ "${PKG_MGR}" == "apt" ]]; then
        apt-get install -y -qq docker-compose-plugin
    elif [[ "${PKG_MGR}" == "dnf" ]]; then
        dnf install -y -q docker-compose-plugin
    fi
}

# ── Create user & directories ────────────────────────────────

setup_directories() {
    log "Setting up directories..."

    if ! id "${HFL_USER}" &>/dev/null; then
        useradd -r -s /bin/false -d "${HFL_INSTALL_DIR}" "${HFL_USER}"
    fi

    mkdir -p "${HFL_INSTALL_DIR}"
    mkdir -p "${HFL_DATA_DIR}"/{postgres,redis,rabbitmq,clickhouse,elasticsearch,prometheus,grafana}
    mkdir -p "${HFL_LOG_DIR}"
    mkdir -p "${HFL_INSTALL_DIR}/config"

    chown -R "${HFL_USER}:${HFL_GROUP}" "${HFL_DATA_DIR}" "${HFL_LOG_DIR}"
}

# ── Generate configuration ───────────────────────────────────

generate_config() {
    log "Generating configuration..."

    local jwt_secret
    jwt_secret=$(openssl rand -base64 48)
    local db_password
    db_password=$(openssl rand -base64 24)
    local redis_password
    redis_password=$(openssl rand -base64 24)
    local rabbitmq_password
    rabbitmq_password=$(openssl rand -base64 24)

    cat > "${HFL_INSTALL_DIR}/config/.env" <<EOF
# HFL Panel Configuration — Generated $(date -Iseconds)
# ═══════════════════════════════════════════════════════

# General
HFL_VERSION=${HFL_VERSION}
HFL_DOMAIN=hfl.lan
HFL_PANEL_PORT=5003
HFL_BACKEND_PORT=8080

# Database
DB_HOST=postgres
DB_PORT=5432
DB_NAME=hfl_panel
DB_USER=hfl
DB_PASSWORD=${db_password}

# Redis
REDIS_HOST=redis
REDIS_PORT=6379
REDIS_PASSWORD=${redis_password}

# RabbitMQ
RABBITMQ_HOST=rabbitmq
RABBITMQ_PORT=5672
RABBITMQ_USER=hfl
RABBITMQ_PASSWORD=${rabbitmq_password}

# Security
JWT_SECRET=${jwt_secret}

# AI (Aurora)
OLLAMA_URL=http://ollama:11434
OLLAMA_MODEL=llama3

# Paths
DATA_DIR=${HFL_DATA_DIR}
LOG_DIR=${HFL_LOG_DIR}
EOF

    chmod 600 "${HFL_INSTALL_DIR}/config/.env"
    chown "${HFL_USER}:${HFL_GROUP}" "${HFL_INSTALL_DIR}/config/.env"

    log "Configuration saved to ${HFL_INSTALL_DIR}/config/.env"
}

# ── Download HFL Panel ───────────────────────────────────────

download_hfl() {
    log "Downloading HFL Panel v${HFL_VERSION}..."

    local base_url="https://github.com/KolyanCat128/HFL-Panel/releases/download/v${HFL_VERSION}"

    curl -fsSL "${base_url}/docker-compose.yml" -o "${HFL_INSTALL_DIR}/docker-compose.yml"

    log "Downloaded docker-compose.yml"
}

# ── Start services ───────────────────────────────────────────

start_services() {
    log "Starting HFL Panel services..."

    cd "${HFL_INSTALL_DIR}"
    docker compose --env-file config/.env up -d

    log "Waiting for services to be healthy..."
    sleep 10

    local retries=30
    until docker compose exec -T backend curl -sf http://localhost:8080/actuator/health &>/dev/null || [[ ${retries} -le 0 ]]; do
        retries=$((retries - 1))
        sleep 2
    done

    if [[ ${retries} -le 0 ]]; then
        warn "Backend health check timed out. Check logs: docker compose logs backend"
    else
        log "Backend is healthy"
    fi
}

# ── Create admin user ────────────────────────────────────────

create_admin() {
    log "Creating admin user..."

    read -rp "Admin email: " admin_email
    read -rsp "Admin password: " admin_password
    echo

    docker compose exec -T backend java -cp app.jar \
        net.hfl.panel.cli.CreateAdmin \
        --email="${admin_email}" \
        --password="${admin_password}" \
        2>/dev/null || {
        warn "CLI admin creation not available. Create via the web interface."
    }
}

# ── Create systemd service ───────────────────────────────────

install_systemd() {
    log "Installing systemd service..."

    cat > /etc/systemd/system/hfl-panel.service <<EOF
[Unit]
Description=HFL Panel
After=docker.service
Requires=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=${HFL_INSTALL_DIR}
ExecStart=/usr/bin/docker compose --env-file config/.env up -d
ExecStop=/usr/bin/docker compose down
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable hfl-panel

    log "Systemd service installed: hfl-panel.service"
}

# ── Print summary ────────────────────────────────────────────

print_summary() {
    local ip
    ip=$(hostname -I | awk '{print $1}')

    echo ""
    echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
    echo -e "${GREEN}  HFL Panel installed successfully!${NC}"
    echo -e "${GREEN}═══════════════════════════════════════════════════════${NC}"
    echo ""
    echo -e "  ${CYAN}Panel URL:${NC}    http://${ip}:5003"
    echo -e "  ${CYAN}Backend API:${NC}  http://${ip}:8080"
    echo -e "  ${CYAN}Config:${NC}       ${HFL_INSTALL_DIR}/config/.env"
    echo -e "  ${CYAN}Data:${NC}         ${HFL_DATA_DIR}"
    echo -e "  ${CYAN}Logs:${NC}         ${HFL_LOG_DIR}"
    echo ""
    echo -e "  ${YELLOW}Commands:${NC}"
    echo -e "    systemctl start hfl-panel"
    echo -e "    systemctl stop hfl-panel"
    echo -e "    systemctl status hfl-panel"
    echo -e "    cd ${HFL_INSTALL_DIR} && docker compose logs -f"
    echo ""
}

# ── Main ─────────────────────────────────────────────────────

main() {
    banner
    preflight
    install_packages
    install_docker
    install_docker_compose
    setup_directories
    generate_config
    download_hfl
    start_services
    install_systemd
    create_admin
    print_summary
}

# Allow sourcing for testing
if [[ "${BASH_SOURCE[0]}" == "${0}" ]]; then
    main "$@"
fi
