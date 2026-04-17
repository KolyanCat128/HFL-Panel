# HFL Panel (Hyper Fabric Layer Panel)

> Unified Hyperscale Infrastructure Platform
> Custom Hypervisor + VDI + NGFW + DLP + Monitoring + Game Panel + AI Assistant

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        HFL Panel (Port 5003)                     │
│  Laravel 11 + React 19 TSX + Tailwind CSS 4 + Webpack            │
├─────────────────────────────────────────────────────────────────┤
│                     Spring Cloud Gateway                         │
├──────────┬──────────┬──────────┬──────────┬─────────────────────┤
│  Auth    │ Billing  │ Firewall │ VM Mgr   │  CS2 Manager        │
│  Module  │ Module   │ Engine   │ Module   │  Module             │
├──────────┴──────────┴──────────┴──────────┴─────────────────────┤
│              Java 21 Backend (Spring Boot 3.3)                   │
├─────────────────────────────────────────────────────────────────┤
│  PostgreSQL 16 │ Redis 7 │ RabbitMQ │ ClickHouse │ Elasticsearch│
├─────────────────────────────────────────────────────────────────┤
│              Go Hypervisor Daemon (Port 4443)                    │
│  QEMU/KVM │ Custom SDN │ NGFW Engine │ Storage │ Metrics        │
├─────────────────────────────────────────────────────────────────┤
│          Custom Unikernel OS (C + Drivers)                       │
│  Type-1 Bare Metal │ Auto-Install │ Auto-Connect                 │
├─────────────────────────────────────────────────────────────────┤
│              Aurora AI Assistant (Ollama)                         │
└─────────────────────────────────────────────────────────────────┘
```

## Monorepo Structure

```
/backend-java       - Spring Boot 3.3 enterprise backend
/hypervisor-go      - Go hypervisor daemon (REST + gRPC)
/laravel-panel      - Laravel 11 + React 19 TSX panel
/ai-core            - Aurora AI assistant system
/k8s                - Kubernetes manifests
/charts             - Helm charts
/scripts            - Installers, ISO builder
/licenseserver      - License authority (private)
/unikernel          - Custom Type-1 hypervisor OS (C)
/docs               - MkDocs Material documentation
```

## Quick Start

```bash
# Install all-in-one
curl -fsSL https://hfl.lan/install.sh | bash

# Or use Docker Compose
docker-compose up -d

# Or use Kubernetes
helm install hfl ./charts/hfl-panel
```

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Backend | Java 21 + Spring Boot 3.3 |
| Hypervisor | Go 1.22 + QEMU/KVM |
| Panel | Laravel 11 + React 19 + TypeScript |
| AI | Ollama (Aurora) |
| Database | PostgreSQL 16 |
| Cache | Redis 7 |
| Queue | RabbitMQ |
| Logs | ClickHouse + HQL |
| Search | Elasticsearch |
| Monitoring | Prometheus + Grafana |
| DNS | BIND9 |
| DHCP | Kea DHCP |
| Auth | JWT + LDAP/AD + All 2FA |

## License

Proprietary — Licensed via HFL License Server (Ed25519 signed)
