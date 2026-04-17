#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════════
#  HFL Hypervisor Node Installer
#  Installs the Go hypervisor daemon on a bare-metal node
# ═══════════════════════════════════════════════════════════════

HFL_VERSION="${HFL_VERSION:-1.0.0}"
HFL_DIR="/opt/hfl-hypervisor"
HFL_USER="hfl-hv"
BACKEND_URL="${BACKEND_URL:-}"
NODE_NAME="${NODE_NAME:-$(hostname)}"

GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

log()   { echo -e "${GREEN}[HFL-HV]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
fatal() { echo -e "${RED}[ERROR]${NC} $*" >&2; exit 1; }

[[ $EUID -ne 0 ]] && fatal "Must run as root"

# ── Install KVM/QEMU ────────────────────────────────────────

install_virtualization() {
    log "Installing virtualization packages..."

    if [[ -f /etc/debian_version ]]; then
        apt-get update -qq
        apt-get install -y -qq \
            qemu-system-x86 qemu-utils qemu-block-extra \
            libvirt-daemon-system libvirt-clients \
            bridge-utils iproute2 nftables \
            ovmf swtpm \
            cpu-checker
    elif [[ -f /etc/redhat-release ]]; then
        dnf install -y -q \
            qemu-kvm qemu-img \
            libvirt libvirt-client \
            bridge-utils iproute nftables \
            edk2-ovmf swtpm
    fi

    # Verify KVM
    if [[ -e /dev/kvm ]]; then
        log "KVM is available"
    else
        warn "KVM not available. VMs will run in emulation mode (slow)"
    fi

    systemctl enable --now libvirtd 2>/dev/null || true
    systemctl enable --now nftables 2>/dev/null || true
}

# ── Setup ────────────────────────────────────────────────────

setup() {
    log "Setting up directories..."
    mkdir -p "${HFL_DIR}"/{bin,config,vms,iso,snapshots}

    if ! id "${HFL_USER}" &>/dev/null; then
        useradd -r -s /bin/false -d "${HFL_DIR}" -G kvm,libvirt "${HFL_USER}" 2>/dev/null || true
    fi
}

# ── Download binary ──────────────────────────────────────────

download() {
    log "Downloading HFL Hypervisor v${HFL_VERSION}..."

    local arch
    arch=$(uname -m)
    case ${arch} in
        x86_64) arch="amd64" ;;
        aarch64) arch="arm64" ;;
    esac

    local url="https://github.com/KolyanCat128/HFL-Panel/releases/download/v${HFL_VERSION}/hfl-hypervisor-linux-${arch}"
    curl -fsSL "${url}" -o "${HFL_DIR}/bin/hfl-hypervisor"
    chmod +x "${HFL_DIR}/bin/hfl-hypervisor"

    log "Binary installed to ${HFL_DIR}/bin/hfl-hypervisor"
}

# ── Generate config ──────────────────────────────────────────

configure() {
    if [[ -z "${BACKEND_URL}" ]]; then
        read -rp "Backend URL (e.g., https://panel.example.com:8080): " BACKEND_URL
    fi

    local node_id
    node_id=$(cat /proc/sys/kernel/random/uuid)

    cat > "${HFL_DIR}/config/hypervisor.env" <<EOF
# HFL Hypervisor Configuration
HFL_NODE_ID=${node_id}
HFL_NODE_NAME=${NODE_NAME}
HFL_API_PORT=4443
HFL_BACKEND_URL=${BACKEND_URL}
HFL_VM_DIR=${HFL_DIR}/vms
HFL_ISO_DIR=${HFL_DIR}/iso
HFL_QEMU_PATH=/usr/bin/qemu-system-x86_64
HFL_STORAGE_BACKEND=dir
HFL_STORAGE_PATH=${HFL_DIR}/vms
HFL_NETWORK_BRIDGE=hfl-br0
HFL_TLS_ENABLED=false
EOF

    chmod 600 "${HFL_DIR}/config/hypervisor.env"
    log "Configuration saved"
}

# ── Setup network bridge ────────────────────────────────────

setup_network() {
    log "Setting up network bridge hfl-br0..."

    if ip link show hfl-br0 &>/dev/null; then
        log "Bridge hfl-br0 already exists"
        return
    fi

    ip link add hfl-br0 type bridge
    ip link set hfl-br0 up

    # Enable IP forwarding
    sysctl -w net.ipv4.ip_forward=1
    echo "net.ipv4.ip_forward=1" >> /etc/sysctl.d/99-hfl.conf

    log "Bridge hfl-br0 created"
}

# ── Systemd service ──────────────────────────────────────────

install_service() {
    cat > /etc/systemd/system/hfl-hypervisor.service <<EOF
[Unit]
Description=HFL Hypervisor Daemon
After=network-online.target libvirtd.service
Wants=network-online.target

[Service]
Type=simple
User=root
Group=root
EnvironmentFile=${HFL_DIR}/config/hypervisor.env
ExecStart=${HFL_DIR}/bin/hfl-hypervisor
Restart=always
RestartSec=5
LimitNOFILE=65535
LimitNPROC=65535

[Install]
WantedBy=multi-user.target
EOF

    systemctl daemon-reload
    systemctl enable hfl-hypervisor
    systemctl start hfl-hypervisor

    log "Service installed and started"
}

# ── Main ─────────────────────────────────────────────────────

main() {
    echo -e "${GREEN}"
    echo "  HFL Hypervisor Node Installer v${HFL_VERSION}"
    echo -e "${NC}"

    install_virtualization
    setup
    download
    configure
    setup_network
    install_service

    echo ""
    log "Hypervisor node installed successfully!"
    log "  Node ID: $(grep HFL_NODE_ID ${HFL_DIR}/config/hypervisor.env | cut -d= -f2)"
    log "  API Port: 4443"
    log "  Status: systemctl status hfl-hypervisor"
    echo ""
}

main "$@"
