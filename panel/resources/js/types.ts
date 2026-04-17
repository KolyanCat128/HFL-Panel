export interface User {
    id: string;
    username: string;
    email: string;
    role: 'ADMIN' | 'OPERATOR' | 'BILLING' | 'SUPPORT' | 'USER';
    status: 'ACTIVE' | 'SUSPENDED' | 'LOCKED';
    two_factor_enabled: boolean;
    created_at: string;
}

export interface VirtualMachine {
    id: string;
    name: string;
    status: 'CREATING' | 'STOPPED' | 'RUNNING' | 'PAUSED' | 'MIGRATING' | 'ERROR';
    cpus: number;
    memory_mb: number;
    disk_gb: number;
    os_template: string;
    ip_address: string;
    node_name: string;
    created_at: string;
}

export interface GameServer {
    id: string;
    name: string;
    game: string;
    status: 'INSTALLING' | 'STOPPED' | 'RUNNING' | 'UPDATING' | 'ERROR';
    ip: string;
    port: number;
    slots: number;
    players_online: number;
    map: string;
    version: string;
    created_at: string;
}

export interface FirewallPolicy {
    id: string;
    name: string;
    description: string;
    default_action: 'ACCEPT' | 'DROP' | 'REJECT';
    rules_count: number;
    enabled: boolean;
}

export interface FirewallRule {
    id: string;
    name: string;
    protocol: 'TCP' | 'UDP' | 'ICMP' | 'ANY';
    source: string;
    destination: string;
    port: number;
    action: 'ACCEPT' | 'DROP' | 'REJECT' | 'LOG';
    priority: number;
    enabled: boolean;
}

export interface HypervisorNode {
    id: string;
    name: string;
    status: 'ONLINE' | 'OFFLINE' | 'MAINTENANCE';
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    vm_count: number;
    ip_address: string;
    uptime: number;
}

export interface Invoice {
    id: string;
    number: string;
    amount: number;
    currency: string;
    status: 'DRAFT' | 'PENDING' | 'PAID' | 'OVERDUE' | 'CANCELLED';
    due_date: string;
    created_at: string;
}

export interface BillingPlan {
    id: string;
    name: string;
    description: string;
    price: number;
    currency: string;
    billing_period: string;
    features: Record<string, any>;
}

export interface Alert {
    id: string;
    severity: 'INFO' | 'WARNING' | 'CRITICAL';
    message: string;
    source: string;
    acknowledged: boolean;
    created_at: string;
}

export interface DashboardStats {
    total_vms: number;
    running_vms: number;
    total_servers: number;
    running_servers: number;
    total_nodes: number;
    online_nodes: number;
    active_alerts: number;
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
    network_in: number;
    network_out: number;
}

export interface Pagination {
    page: number;
    size: number;
    total: number;
    total_pages: number;
}

export interface PageProps {
    auth: {
        user: User;
    };
    flash: {
        success?: string;
        error?: string;
    };
}
