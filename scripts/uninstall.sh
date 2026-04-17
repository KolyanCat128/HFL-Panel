#!/usr/bin/env bash
set -euo pipefail

# ═══════════════════════════════════════════════════════════════
#  HFL Panel — Uninstaller
# ═══════════════════════════════════════════════════════════════

RED='\033[0;31m'
YELLOW='\033[1;33m'
GREEN='\033[0;32m'
NC='\033[0m'

HFL_INSTALL_DIR="${HFL_INSTALL_DIR:-/opt/hfl}"
HFL_DATA_DIR="${HFL_DATA_DIR:-/var/lib/hfl}"
HFL_LOG_DIR="${HFL_LOG_DIR:-/var/log/hfl}"

[[ $EUID -ne 0 ]] && { echo -e "${RED}Must run as root${NC}"; exit 1; }

echo -e "${YELLOW}╔═══════════════════════════════════════╗${NC}"
echo -e "${YELLOW}║  HFL Panel Uninstaller                ║${NC}"
echo -e "${YELLOW}╚═══════════════════════════════════════╝${NC}"
echo ""

read -rp "This will REMOVE HFL Panel and all data. Type 'yes' to confirm: " confirm
[[ "${confirm}" != "yes" ]] && { echo "Cancelled."; exit 0; }

echo ""

# Stop services
echo -e "${YELLOW}Stopping services...${NC}"
systemctl stop hfl-panel 2>/dev/null || true
systemctl disable hfl-panel 2>/dev/null || true
systemctl stop hfl-hypervisor 2>/dev/null || true
systemctl disable hfl-hypervisor 2>/dev/null || true

# Stop Docker containers
if [[ -f "${HFL_INSTALL_DIR}/docker-compose.yml" ]]; then
    cd "${HFL_INSTALL_DIR}"
    docker compose down -v 2>/dev/null || true
fi

# Remove systemd services
rm -f /etc/systemd/system/hfl-panel.service
rm -f /etc/systemd/system/hfl-hypervisor.service
systemctl daemon-reload

# Ask about data
read -rp "Remove all data (${HFL_DATA_DIR})? [y/N]: " remove_data
if [[ "${remove_data}" =~ ^[Yy]$ ]]; then
    echo -e "${RED}Removing data...${NC}"
    rm -rf "${HFL_DATA_DIR}"
fi

# Remove installation
echo "Removing installation files..."
rm -rf "${HFL_INSTALL_DIR}"
rm -rf "${HFL_LOG_DIR}"
rm -rf /opt/hfl-hypervisor

# Remove user
userdel hfl 2>/dev/null || true
userdel hfl-hv 2>/dev/null || true

echo ""
echo -e "${GREEN}HFL Panel has been uninstalled.${NC}"
