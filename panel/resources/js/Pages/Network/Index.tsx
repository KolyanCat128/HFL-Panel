import { useState, useEffect, useRef, useCallback } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import { t } from '@/i18n';

interface NetworkNode {
    id: string;
    label: string;
    type: 'hypervisor' | 'switch' | 'router' | 'firewall' | 'vm' | 'subnet';
    x: number;
    y: number;
    status: 'online' | 'offline' | 'warning';
    metadata?: Record<string, string>;
}

interface NetworkLink {
    id: string;
    source: string;
    target: string;
    type: 'physical' | 'vxlan' | 'vlan' | 'vpn' | 'bridge';
    bandwidth?: string;
    latency?: number;
}

interface Subnet {
    id: number;
    cidr: string;
    gateway: string;
    vlan_id?: number;
    used: number;
    total: number;
    type: string;
}

interface Props {
    subnets: Subnet[];
    topology: { nodes: NetworkNode[]; links: NetworkLink[] };
}

export default function NetworkIndex({ subnets, topology }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [selectedNode, setSelectedNode] = useState<NetworkNode | null>(null);
    const [tab, setTab] = useState<'topology' | 'subnets' | 'vlans'>('topology');

    const statusColors: Record<string, string> = {
        online: '#39FF14',
        offline: '#ef4444',
        warning: '#eab308',
    };

    const linkColors: Record<string, string> = {
        physical: '#39FF14',
        vxlan: '#06b6d4',
        vlan: '#a855f7',
        vpn: '#f59e0b',
        bridge: '#6b7280',
    };

    const drawTopology = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * 2;
        canvas.height = rect.height * 2;
        ctx.scale(2, 2);

        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(0, 0, rect.width, rect.height);

        // Grid
        ctx.strokeStyle = '#1a1a1a';
        ctx.lineWidth = 0.5;
        for (let x = 0; x < rect.width; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, rect.height);
            ctx.stroke();
        }
        for (let y = 0; y < rect.height; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(rect.width, y);
            ctx.stroke();
        }

        const nodeMap = new Map(topology.nodes.map(n => [n.id, n]));

        // Links
        topology.links.forEach(link => {
            const src = nodeMap.get(link.source);
            const tgt = nodeMap.get(link.target);
            if (!src || !tgt) return;
            ctx.beginPath();
            ctx.strokeStyle = linkColors[link.type] ?? '#333';
            ctx.lineWidth = link.type === 'physical' ? 2 : 1;
            if (link.type === 'vxlan' || link.type === 'vpn') ctx.setLineDash([5, 5]);
            else ctx.setLineDash([]);
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(tgt.x, tgt.y);
            ctx.stroke();
            ctx.setLineDash([]);
        });

        // Nodes
        topology.nodes.forEach(node => {
            const color = statusColors[node.status] ?? '#666';
            ctx.fillStyle = '#111';
            ctx.strokeStyle = color;
            ctx.lineWidth = 2;

            if (node.type === 'router' || node.type === 'firewall') {
                ctx.beginPath();
                ctx.arc(node.x, node.y, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            } else if (node.type === 'switch') {
                const s = 14;
                ctx.beginPath();
                ctx.moveTo(node.x, node.y - s);
                ctx.lineTo(node.x + s, node.y);
                ctx.lineTo(node.x, node.y + s);
                ctx.lineTo(node.x - s, node.y);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            } else {
                ctx.fillRect(node.x - 16, node.y - 12, 32, 24);
                ctx.strokeRect(node.x - 16, node.y - 12, 32, 24);
            }

            // Label
            ctx.fillStyle = '#ccc';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(node.label, node.x, node.y + 28);

            // Status dot
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(node.x + 14, node.y - 10, 3, 0, Math.PI * 2);
            ctx.fill();
        });
    }, [topology]);

    useEffect(() => {
        if (tab === 'topology') drawTopology();
    }, [tab, drawTopology]);

    const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const found = topology.nodes.find(n => Math.hypot(n.x - x, n.y - y) < 20);
        setSelectedNode(found ?? null);
    };

    return (
        <AppLayout title={t('nav.network')}>
            <div className="space-y-4">
                <div className="flex gap-2">
                    {(['topology', 'subnets', 'vlans'] as const).map(t => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`px-4 py-1.5 rounded text-sm transition-colors ${
                                tab === t ? 'bg-hfl-green text-black font-bold' : 'bg-hfl-dark-lighter text-hfl-text-dim'
                            }`}
                        >
                            {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                    ))}
                </div>

                {tab === 'topology' && (
                    <div className="grid grid-cols-[1fr_300px] gap-4">
                        <div className="hfl-card p-0 overflow-hidden">
                            <canvas
                                ref={canvasRef}
                                onClick={handleCanvasClick}
                                className="w-full h-[600px] cursor-crosshair"
                            />
                        </div>
                        <div className="hfl-card">
                            <h3 className="text-sm font-medium mb-3">
                                {selectedNode ? selectedNode.label : 'Select a node'}
                            </h3>
                            {selectedNode ? (
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-hfl-text-dim">Type</span>
                                        <span className="text-hfl-text capitalize">{selectedNode.type}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-hfl-text-dim">Status</span>
                                        <span style={{ color: statusColors[selectedNode.status] }}>{selectedNode.status}</span>
                                    </div>
                                    {selectedNode.metadata && Object.entries(selectedNode.metadata).map(([k, v]) => (
                                        <div key={k} className="flex justify-between">
                                            <span className="text-hfl-text-dim">{k}</span>
                                            <span className="font-mono text-xs">{v}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-xs text-hfl-text-dim">Click a node on the topology map to view details.</p>
                            )}
                            <div className="mt-4 pt-3 border-t border-hfl-border">
                                <h4 className="text-xs font-medium text-hfl-text-dim mb-2">Legend</h4>
                                <div className="space-y-1">
                                    {Object.entries(linkColors).map(([type, color]) => (
                                        <div key={type} className="flex items-center gap-2 text-xs">
                                            <div className="w-6 h-0.5" style={{ background: color }} />
                                            <span className="text-hfl-text-dim capitalize">{type}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {tab === 'subnets' && (
                    <div className="hfl-card p-0 overflow-hidden">
                        <table className="hfl-table w-full">
                            <thead>
                                <tr>
                                    <th>CIDR</th>
                                    <th>Gateway</th>
                                    <th>Type</th>
                                    <th>VLAN</th>
                                    <th>Usage</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {subnets.map(s => (
                                    <tr key={s.id}>
                                        <td className="font-mono text-hfl-green">{s.cidr}</td>
                                        <td className="font-mono text-sm">{s.gateway}</td>
                                        <td className="capitalize text-sm">{s.type}</td>
                                        <td className="font-mono text-sm">{s.vlan_id ?? '—'}</td>
                                        <td>
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 h-1.5 bg-hfl-dark-lighter rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full bg-hfl-green rounded-full"
                                                        style={{ width: `${(s.used / s.total) * 100}%` }}
                                                    />
                                                </div>
                                                <span className="text-xs font-mono text-hfl-text-dim">
                                                    {s.used}/{s.total}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <a href={`/network/subnets/${s.id}`} className="text-hfl-green text-sm hover:underline">Manage</a>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {tab === 'vlans' && (
                    <div className="hfl-card">
                        <p className="text-hfl-text-dim text-sm">VLAN management coming via SDN controller integration.</p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
