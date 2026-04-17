import AppLayout from '@/Layouts/AppLayout';
import type { HypervisorNode, Pagination } from '@/types';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import Paginator from '@/Components/Paginator';

interface Props {
    nodes: Pagination<HypervisorNode>;
}

export default function MonitoringNodes({ nodes }: Props) {
    const columns = [
        { key: 'name', header: 'Node', render: (n: HypervisorNode) => (
            <div>
                <span className="text-hfl-text font-medium">{n.name}</span>
                <div className="text-xs text-hfl-text-dim font-mono">{n.hostname}:{n.port}</div>
            </div>
        )},
        { key: 'status', header: 'Status', render: (n: HypervisorNode) => (
            <StatusBadge status={n.status} />
        )},
        { key: 'cpu', header: 'CPU', render: (n: HypervisorNode) => (
            <div className="w-24">
                <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-hfl-text-dim">{n.cpu_used ?? 0} / {n.cpu_total ?? 0}</span>
                </div>
                <div className="h-1.5 bg-hfl-dark-lighter rounded-full overflow-hidden">
                    <div className="h-full bg-hfl-green rounded-full" style={{
                        width: `${n.cpu_total ? ((n.cpu_used ?? 0) / n.cpu_total) * 100 : 0}%`
                    }} />
                </div>
            </div>
        )},
        { key: 'memory', header: 'Memory', render: (n: HypervisorNode) => (
            <div className="w-24">
                <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-hfl-text-dim">
                        {((n.memory_used ?? 0) / 1024).toFixed(0)}G / {((n.memory_total ?? 0) / 1024).toFixed(0)}G
                    </span>
                </div>
                <div className="h-1.5 bg-hfl-dark-lighter rounded-full overflow-hidden">
                    <div className="h-full bg-cyan-500 rounded-full" style={{
                        width: `${n.memory_total ? ((n.memory_used ?? 0) / n.memory_total) * 100 : 0}%`
                    }} />
                </div>
            </div>
        )},
        { key: 'storage', header: 'Storage', render: (n: HypervisorNode) => (
            <div className="w-24">
                <div className="flex justify-between text-xs mb-0.5">
                    <span className="text-hfl-text-dim">
                        {((n.storage_used ?? 0) / 1024).toFixed(0)}G / {((n.storage_total ?? 0) / 1024).toFixed(0)}G
                    </span>
                </div>
                <div className="h-1.5 bg-hfl-dark-lighter rounded-full overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{
                        width: `${n.storage_total ? ((n.storage_used ?? 0) / n.storage_total) * 100 : 0}%`
                    }} />
                </div>
            </div>
        )},
        { key: 'vms', header: 'VMs', render: (n: HypervisorNode) => (
            <span className="font-mono text-hfl-green">{n.vm_count ?? 0}</span>
        )},
        { key: 'uptime', header: 'Uptime', render: (n: HypervisorNode) => {
            if (!n.uptime) return <span className="text-hfl-text-dim">—</span>;
            const d = Math.floor(n.uptime / 86400);
            const h = Math.floor((n.uptime % 86400) / 3600);
            return <span className="font-mono text-sm">{d}d {h}h</span>;
        }},
    ];

    return (
        <AppLayout title="Nodes">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <h2 className="text-sm font-medium text-hfl-text">
                        Hypervisor Nodes ({nodes.total})
                    </h2>
                    <a href="/monitoring/nodes/add" className="hfl-btn-primary text-sm">+ Add Node</a>
                </div>

                <div className="hfl-card p-0 overflow-hidden">
                    <DataTable columns={columns} data={nodes.data} keyField="id" />
                </div>

                <Paginator pagination={nodes} />
            </div>
        </AppLayout>
    );
}
