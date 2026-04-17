import { useEffect, useRef, useCallback, useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';

interface TopoNode {
    id: string;
    label: string;
    type: 'hypervisor' | 'switch' | 'router' | 'firewall' | 'vm' | 'subnet' | 'internet';
    group?: string;
    ip?: string;
}

interface TopoLink {
    source: string;
    target: string;
    type: string;
    bandwidth?: string;
}

interface Props {
    nodes: TopoNode[];
    links: TopoLink[];
}

interface SimNode extends TopoNode {
    x: number;
    y: number;
    vx: number;
    vy: number;
    fx?: number;
    fy?: number;
}

export default function Topology({ nodes, links }: Props) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const nodesRef = useRef<SimNode[]>([]);
    const dragRef = useRef<SimNode | null>(null);
    const [hovered, setHovered] = useState<SimNode | null>(null);
    const animRef = useRef<number>(0);

    // Force-directed layout
    const initSimulation = useCallback(() => {
        nodesRef.current = nodes.map((n, i) => ({
            ...n,
            x: 400 + Math.cos(i * 2.4) * 200 + Math.random() * 50,
            y: 300 + Math.sin(i * 2.4) * 200 + Math.random() * 50,
            vx: 0,
            vy: 0,
        }));
    }, [nodes]);

    const simulate = useCallback(() => {
        const sn = nodesRef.current;
        const nodeMap = new Map(sn.map(n => [n.id, n]));

        // Repulsion
        for (let i = 0; i < sn.length; i++) {
            for (let j = i + 1; j < sn.length; j++) {
                const dx = sn[j].x - sn[i].x;
                const dy = sn[j].y - sn[i].y;
                const dist = Math.max(Math.hypot(dx, dy), 1);
                const force = 5000 / (dist * dist);
                const fx = (dx / dist) * force;
                const fy = (dy / dist) * force;
                if (!sn[i].fx) { sn[i].vx -= fx; sn[i].vy -= fy; }
                if (!sn[j].fx) { sn[j].vx += fx; sn[j].vy += fy; }
            }
        }

        // Attraction (links)
        links.forEach(link => {
            const src = nodeMap.get(link.source);
            const tgt = nodeMap.get(link.target);
            if (!src || !tgt) return;
            const dx = tgt.x - src.x;
            const dy = tgt.y - src.y;
            const dist = Math.hypot(dx, dy);
            const force = (dist - 120) * 0.01;
            const fx = (dx / Math.max(dist, 1)) * force;
            const fy = (dy / Math.max(dist, 1)) * force;
            if (!src.fx) { src.vx += fx; src.vy += fy; }
            if (!tgt.fx) { tgt.vx -= fx; tgt.vy -= fy; }
        });

        // Center gravity
        sn.forEach(n => {
            if (n.fx !== undefined) return;
            n.vx += (400 - n.x) * 0.001;
            n.vy += (300 - n.y) * 0.001;
            n.vx *= 0.9;
            n.vy *= 0.9;
            n.x += n.vx;
            n.y += n.vy;
        });
    }, [links]);

    const draw = useCallback(() => {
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

        const nodeMap = new Map(nodesRef.current.map(n => [n.id, n]));

        // Links
        links.forEach(link => {
            const src = nodeMap.get(link.source);
            const tgt = nodeMap.get(link.target);
            if (!src || !tgt) return;
            ctx.beginPath();
            ctx.strokeStyle = link.type === 'vpn' ? '#f59e0b' : link.type === 'vxlan' ? '#06b6d4' : '#333';
            ctx.lineWidth = 1;
            if (link.type === 'vpn' || link.type === 'vxlan') ctx.setLineDash([4, 4]);
            else ctx.setLineDash([]);
            ctx.moveTo(src.x, src.y);
            ctx.lineTo(tgt.x, tgt.y);
            ctx.stroke();
            ctx.setLineDash([]);

            if (link.bandwidth) {
                const mx = (src.x + tgt.x) / 2;
                const my = (src.y + tgt.y) / 2;
                ctx.fillStyle = '#555';
                ctx.font = '8px JetBrains Mono';
                ctx.textAlign = 'center';
                ctx.fillText(link.bandwidth, mx, my - 4);
            }
        });

        // Nodes
        nodesRef.current.forEach(node => {
            const isHovered = hovered?.id === node.id;
            const r = isHovered ? 22 : 16;
            ctx.fillStyle = isHovered ? '#1a1a1a' : '#111';
            ctx.strokeStyle = node.type === 'internet' ? '#ef4444' : '#39FF14';
            ctx.lineWidth = isHovered ? 2.5 : 1.5;

            ctx.beginPath();
            ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Icon text
            ctx.fillStyle = '#39FF14';
            ctx.font = `${isHovered ? 10 : 8}px JetBrains Mono`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const icons: Record<string, string> = {
                hypervisor: 'HV', switch: 'SW', router: 'RT', firewall: 'FW',
                vm: 'VM', subnet: 'SN', internet: 'WAN',
            };
            ctx.fillText(icons[node.type] ?? '?', node.x, node.y);

            // Label
            ctx.fillStyle = '#999';
            ctx.font = '9px JetBrains Mono';
            ctx.textBaseline = 'top';
            ctx.fillText(node.label, node.x, node.y + r + 4);

            if (node.ip) {
                ctx.fillStyle = '#555';
                ctx.font = '7px JetBrains Mono';
                ctx.fillText(node.ip, node.x, node.y + r + 16);
            }
        });
    }, [links, hovered]);

    useEffect(() => {
        initSimulation();
        let running = true;
        const loop = () => {
            if (!running) return;
            simulate();
            draw();
            animRef.current = requestAnimationFrame(loop);
        };
        loop();
        return () => { running = false; cancelAnimationFrame(animRef.current); };
    }, [initSimulation, simulate, draw]);

    const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (dragRef.current) {
            dragRef.current.fx = x;
            dragRef.current.fy = y;
            dragRef.current.x = x;
            dragRef.current.y = y;
            return;
        }

        const found = nodesRef.current.find(n => Math.hypot(n.x - x, n.y - y) < 20);
        setHovered(found ?? null);
    };

    const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const found = nodesRef.current.find(n => Math.hypot(n.x - x, n.y - y) < 20);
        if (found) {
            dragRef.current = found;
            found.fx = x;
            found.fy = y;
        }
    };

    const handleMouseUp = () => {
        if (dragRef.current) {
            delete dragRef.current.fx;
            delete dragRef.current.fy;
            dragRef.current = null;
        }
    };

    return (
        <AppLayout title="Network Topology">
            <div className="hfl-card p-0 overflow-hidden">
                <div className="px-4 py-2 border-b border-hfl-border flex justify-between items-center">
                    <h3 className="text-sm font-medium">Interactive Topology Map</h3>
                    <div className="flex gap-3 text-xs text-hfl-text-dim">
                        <span>Nodes: {nodes.length}</span>
                        <span>Links: {links.length}</span>
                        <span className="text-hfl-green">● Drag nodes to rearrange</span>
                    </div>
                </div>
                <canvas
                    ref={canvasRef}
                    onMouseMove={handleMouseMove}
                    onMouseDown={handleMouseDown}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    className="w-full h-[650px] cursor-grab active:cursor-grabbing"
                />
            </div>
        </AppLayout>
    );
}
