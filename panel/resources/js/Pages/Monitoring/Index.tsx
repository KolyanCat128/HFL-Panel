import AppLayout from '@/Layouts/AppLayout';
import StatCard from '@/Components/StatCard';
import MetricChart from '@/Components/MetricChart';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import { t } from '@/i18n';
import type { DashboardStats, HypervisorNode, Alert } from '@/types';

interface Props {
    stats: DashboardStats & {
        nodes?: HypervisorNode[];
        recent_alerts?: Alert[];
        cpu_history?: Array<{ time: string; value: number }>;
        mem_history?: Array<{ time: string; value: number }>;
        net_history?: Array<{ time: string; value: number }>;
    };
}

export default function MonitoringIndex({ stats }: Props) {
    const nodeColumns = [
        { key: 'name', header: 'Node', render: (n: HypervisorNode) => (
            <span className="text-hfl-green font-mono">{n.name}</span>
        )},
        { key: 'status', header: 'Status', render: (n: HypervisorNode) => (
            <StatusBadge status={n.status} />
        )},
        { key: 'cpu_usage', header: 'CPU', render: (n: HypervisorNode) => (
            <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-hfl-dark-2 rounded overflow-hidden">
                    <div className="h-full bg-hfl-green rounded" style={{ width: `${n.cpu_usage}%` }} />
                </div>
                <span className="font-mono text-xs">{n.cpu_usage.toFixed(0)}%</span>
            </div>
        )},
        { key: 'memory_usage', header: 'Memory', render: (n: HypervisorNode) => (
            <div className="flex items-center gap-2">
                <div className="w-20 h-1.5 bg-hfl-dark-2 rounded overflow-hidden">
                    <div className="h-full bg-hfl-blue rounded" style={{ width: `${n.memory_usage}%` }} />
                </div>
                <span className="font-mono text-xs">{n.memory_usage.toFixed(0)}%</span>
            </div>
        )},
        { key: 'vm_count', header: 'VMs', render: (n: HypervisorNode) => (
            <span className="font-mono">{n.vm_count}</span>
        )},
        { key: 'uptime', header: 'Uptime', render: (n: HypervisorNode) => {
            const days = Math.floor(n.uptime / 86400);
            const hours = Math.floor((n.uptime % 86400) / 3600);
            return <span className="font-mono text-xs">{days}d {hours}h</span>;
        }},
    ];

    const alertColumns = [
        { key: 'severity', header: '', render: (a: Alert) => (
            <span className={`text-xs ${
                a.severity === 'CRITICAL' ? 'text-hfl-red' :
                a.severity === 'WARNING' ? 'text-hfl-yellow' : 'text-hfl-blue'
            }`}>●</span>
        ), width: '30px' },
        { key: 'message', header: 'Alert' },
        { key: 'source', header: 'Source', render: (a: Alert) => (
            <span className="font-mono text-xs">{a.source}</span>
        )},
        { key: 'created_at', header: 'Time', render: (a: Alert) => (
            <span className="text-xs text-hfl-text-dim">{new Date(a.created_at).toLocaleString()}</span>
        )},
    ];

    return (
        <AppLayout title={t('nav.monitoring')}>
            <div className="space-y-4">
                {/* Stats row */}
                <div className="grid grid-cols-4 gap-4">
                    <StatCard label="Nodes Online" value={`${stats?.online_nodes ?? 0}/${stats?.total_nodes ?? 0}`} icon="◎" />
                    <StatCard label="Avg CPU" value={`${(stats?.cpu_usage ?? 0).toFixed(1)}%`} icon="⬡" />
                    <StatCard label="Avg Memory" value={`${(stats?.memory_usage ?? 0).toFixed(1)}%`} icon="▣" />
                    <StatCard label="Active Alerts" value={stats?.active_alerts ?? 0} icon="⚠" color={stats?.active_alerts ? 'hfl-red' : 'hfl-green'} />
                </div>

                {/* Charts */}
                <div className="grid grid-cols-3 gap-4">
                    <div className="hfl-card">
                        <MetricChart title="CPU Usage" data={stats?.cpu_history ?? []} color="#39FF14" />
                    </div>
                    <div className="hfl-card">
                        <MetricChart title="Memory Usage" data={stats?.mem_history ?? []} color="#3399ff" />
                    </div>
                    <div className="hfl-card">
                        <MetricChart title="Network I/O" data={stats?.net_history ?? []} color="#ffcc00" unit=" MB/s" />
                    </div>
                </div>

                {/* Nodes table */}
                <div className="hfl-card p-0 overflow-hidden">
                    <div className="px-4 py-3 border-b border-hfl-border">
                        <h3 className="text-sm font-medium">Hypervisor Nodes</h3>
                    </div>
                    <DataTable columns={nodeColumns} data={stats?.nodes ?? []} keyField="id" />
                </div>

                {/* Alerts */}
                <div className="hfl-card p-0 overflow-hidden">
                    <div className="px-4 py-3 border-b border-hfl-border flex justify-between">
                        <h3 className="text-sm font-medium">Recent Alerts</h3>
                        <a href="/monitoring/alerts" className="text-hfl-green text-sm hover:underline">View all →</a>
                    </div>
                    <DataTable columns={alertColumns} data={stats?.recent_alerts ?? []} keyField="id" />
                </div>
            </div>
        </AppLayout>
    );
}
