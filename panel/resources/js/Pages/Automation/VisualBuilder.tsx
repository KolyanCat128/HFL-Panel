import { useCallback, useState } from 'react';
import {
    ReactFlow,
    addEdge,
    useNodesState,
    useEdgesState,
    Controls,
    Background,
    MiniMap,
    Panel,
    type Node,
    type Edge,
    type Connection,
    type NodeTypes,
    Handle,
    Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import AppLayout from '@/Layouts/AppLayout';
import { router } from '@inertiajs/react';

// Custom node types
const TriggerNode = ({ data }: { data: any }) => (
    <div className="bg-[#1a1a1a] border-2 border-hfl-green rounded-lg px-4 py-3 min-w-[180px]">
        <Handle type="source" position={Position.Bottom} className="!bg-hfl-green !w-3 !h-3" />
        <div className="text-xs text-hfl-green font-bold mb-1">⚡ TRIGGER</div>
        <div className="text-sm text-hfl-text">{data.label}</div>
        {data.config?.event && <div className="text-xs text-hfl-text-dim mt-1 font-mono">{data.config.event}</div>}
    </div>
);

const ActionNode = ({ data }: { data: any }) => (
    <div className="bg-[#1a1a1a] border-2 border-cyan-500 rounded-lg px-4 py-3 min-w-[180px]">
        <Handle type="target" position={Position.Top} className="!bg-cyan-500 !w-3 !h-3" />
        <Handle type="source" position={Position.Bottom} className="!bg-cyan-500 !w-3 !h-3" />
        <div className="text-xs text-cyan-500 font-bold mb-1">▶ ACTION</div>
        <div className="text-sm text-hfl-text">{data.label}</div>
        {data.config?.target && <div className="text-xs text-hfl-text-dim mt-1 font-mono">{data.config.target}</div>}
    </div>
);

const ConditionNode = ({ data }: { data: any }) => (
    <div className="bg-[#1a1a1a] border-2 border-yellow-500 rounded-lg px-4 py-3 min-w-[180px]">
        <Handle type="target" position={Position.Top} className="!bg-yellow-500 !w-3 !h-3" />
        <Handle type="source" position={Position.Bottom} id="true" className="!bg-green-500 !w-3 !h-3 !left-[30%]" />
        <Handle type="source" position={Position.Bottom} id="false" className="!bg-red-500 !w-3 !h-3 !left-[70%]" />
        <div className="text-xs text-yellow-500 font-bold mb-1">◆ CONDITION</div>
        <div className="text-sm text-hfl-text">{data.label}</div>
        <div className="flex justify-between mt-2 text-xs">
            <span className="text-green-400">True ↓</span>
            <span className="text-red-400">↓ False</span>
        </div>
    </div>
);

const LoopNode = ({ data }: { data: any }) => (
    <div className="bg-[#1a1a1a] border-2 border-purple-500 rounded-lg px-4 py-3 min-w-[180px]">
        <Handle type="target" position={Position.Top} className="!bg-purple-500 !w-3 !h-3" />
        <Handle type="source" position={Position.Bottom} className="!bg-purple-500 !w-3 !h-3" />
        <div className="text-xs text-purple-500 font-bold mb-1">↻ LOOP</div>
        <div className="text-sm text-hfl-text">{data.label}</div>
        {data.config?.iterations && <div className="text-xs text-hfl-text-dim mt-1 font-mono">×{data.config.iterations}</div>}
    </div>
);

const NotifyNode = ({ data }: { data: any }) => (
    <div className="bg-[#1a1a1a] border-2 border-orange-500 rounded-lg px-4 py-3 min-w-[180px]">
        <Handle type="target" position={Position.Top} className="!bg-orange-500 !w-3 !h-3" />
        <Handle type="source" position={Position.Bottom} className="!bg-orange-500 !w-3 !h-3" />
        <div className="text-xs text-orange-500 font-bold mb-1">🔔 NOTIFY</div>
        <div className="text-sm text-hfl-text">{data.label}</div>
        {data.config?.channel && <div className="text-xs text-hfl-text-dim mt-1 font-mono">{data.config.channel}</div>}
    </div>
);

const nodeTypes: NodeTypes = {
    trigger: TriggerNode,
    action: ActionNode,
    condition: ConditionNode,
    loop: LoopNode,
    notify: NotifyNode,
};

interface FlowDefinition {
    id: number;
    name: string;
    description: string;
    nodes: Node[];
    edges: Edge[];
    enabled: boolean;
}

interface Props {
    flows: FlowDefinition[];
    current_flow?: FlowDefinition;
}

const palette = [
    { type: 'trigger', label: 'Event Trigger', category: 'Triggers', items: [
        { label: 'VM State Change', config: { event: 'vm.state_change' } },
        { label: 'High CPU Alert', config: { event: 'alert.cpu_high' } },
        { label: 'Schedule (Cron)', config: { event: 'cron', schedule: '*/5 * * * *' } },
        { label: 'Webhook', config: { event: 'webhook.incoming' } },
        { label: 'New Invoice', config: { event: 'billing.invoice_created' } },
    ]},
    { type: 'action', label: 'Actions', category: 'Actions', items: [
        { label: 'Create VM', config: { target: 'vm.create' } },
        { label: 'Start/Stop VM', config: { target: 'vm.lifecycle' } },
        { label: 'Scale Resources', config: { target: 'vm.resize' } },
        { label: 'Add Firewall Rule', config: { target: 'firewall.add_rule' } },
        { label: 'Run Script', config: { target: 'script.execute' } },
        { label: 'Create Snapshot', config: { target: 'vm.snapshot' } },
        { label: 'DNS Update', config: { target: 'dns.update' } },
    ]},
    { type: 'condition', label: 'Conditions', category: 'Logic', items: [
        { label: 'If CPU > Threshold', config: { metric: 'cpu', operator: '>', value: 80 } },
        { label: 'If VM Status', config: { check: 'vm.status' } },
        { label: 'If Time Window', config: { check: 'time.in_window' } },
        { label: 'If User Role', config: { check: 'user.role' } },
    ]},
    { type: 'loop', label: 'Loops', category: 'Logic', items: [
        { label: 'For Each VM', config: { target: 'vm.list' } },
        { label: 'For Each Node', config: { target: 'node.list' } },
        { label: 'Repeat N Times', config: { iterations: 3 } },
    ]},
    { type: 'notify', label: 'Notifications', category: 'Notify', items: [
        { label: 'Email', config: { channel: 'email' } },
        { label: 'Discord', config: { channel: 'discord' } },
        { label: 'Telegram', config: { channel: 'telegram' } },
        { label: 'Slack', config: { channel: 'slack' } },
        { label: 'Webhook', config: { channel: 'webhook' } },
    ]},
];

export default function VisualBuilder({ flows, current_flow }: Props) {
    const [nodes, setNodes, onNodesChange] = useNodesState(current_flow?.nodes ?? []);
    const [edges, setEdges, onEdgesChange] = useEdgesState(current_flow?.edges ?? []);
    const [flowName, setFlowName] = useState(current_flow?.name ?? 'New Flow');
    const [sidePanel, setSidePanel] = useState<'palette' | 'config' | null>('palette');
    const [selectedNode, setSelectedNode] = useState<Node | null>(null);

    const onConnect = useCallback((connection: Connection) => {
        setEdges(eds => addEdge({
            ...connection,
            animated: true,
            style: { stroke: '#39FF14', strokeWidth: 2 },
        }, eds));
    }, [setEdges]);

    const addNode = (type: string, label: string, config: Record<string, any>) => {
        const id = `${type}_${Date.now()}`;
        const newNode: Node = {
            id,
            type,
            position: { x: 250 + Math.random() * 200, y: 100 + nodes.length * 100 },
            data: { label, config },
        };
        setNodes(nds => [...nds, newNode]);
    };

    const onNodeClick = (_: React.MouseEvent, node: Node) => {
        setSelectedNode(node);
        setSidePanel('config');
    };

    const saveFlow = () => {
        const payload = { name: flowName, nodes, edges };
        if (current_flow?.id) {
            router.put(`/automation/flows/${current_flow.id}`, payload);
        } else {
            router.post('/automation/flows', payload);
        }
    };

    const deleteFlow = () => {
        if (current_flow?.id && confirm('Delete this flow?')) {
            router.delete(`/automation/flows/${current_flow.id}`);
        }
    };

    return (
        <AppLayout title="Visual Builder">
            <div className="grid grid-cols-[240px_1fr] gap-0 h-[calc(100vh-120px)] -m-4">
                {/* Side panel */}
                <div className="bg-[#0d0d0d] border-r border-hfl-border overflow-y-auto">
                    <div className="p-3 border-b border-hfl-border flex gap-1">
                        <button
                            onClick={() => setSidePanel('palette')}
                            className={`flex-1 py-1 text-xs rounded ${sidePanel === 'palette' ? 'bg-hfl-green text-black' : 'text-hfl-text-dim'}`}
                        >
                            Palette
                        </button>
                        <button
                            onClick={() => setSidePanel('config')}
                            className={`flex-1 py-1 text-xs rounded ${sidePanel === 'config' ? 'bg-hfl-green text-black' : 'text-hfl-text-dim'}`}
                        >
                            Config
                        </button>
                    </div>

                    {sidePanel === 'palette' && (
                        <div className="p-2 space-y-3">
                            {palette.map(group => (
                                <div key={group.category}>
                                    <div className="text-xs text-hfl-text-dim uppercase tracking-wider px-1 mb-1">
                                        {group.category}
                                    </div>
                                    <div className="space-y-1">
                                        {group.items.map(item => (
                                            <button
                                                key={item.label}
                                                onClick={() => addNode(group.type, item.label, item.config)}
                                                className="w-full text-left px-2 py-1.5 rounded text-xs hover:bg-hfl-dark-lighter text-hfl-text transition-colors"
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {sidePanel === 'config' && selectedNode && (
                        <div className="p-3 space-y-3">
                            <h4 className="text-sm font-medium text-hfl-text">{selectedNode.data.label}</h4>
                            <div>
                                <label className="text-xs text-hfl-text-dim">Label</label>
                                <input
                                    className="hfl-input w-full text-sm"
                                    value={selectedNode.data.label}
                                    onChange={e => {
                                        setNodes(nds => nds.map(n =>
                                            n.id === selectedNode.id ? { ...n, data: { ...n.data, label: e.target.value } } : n
                                        ));
                                    }}
                                />
                            </div>
                            {selectedNode.data.config && Object.entries(selectedNode.data.config).map(([key, val]) => (
                                <div key={key}>
                                    <label className="text-xs text-hfl-text-dim">{key}</label>
                                    <input
                                        className="hfl-input w-full text-sm"
                                        value={String(val)}
                                        onChange={e => {
                                            setNodes(nds => nds.map(n =>
                                                n.id === selectedNode.id
                                                    ? { ...n, data: { ...n.data, config: { ...n.data.config, [key]: e.target.value } } }
                                                    : n
                                            ));
                                        }}
                                    />
                                </div>
                            ))}
                            <button
                                onClick={() => {
                                    setNodes(nds => nds.filter(n => n.id !== selectedNode.id));
                                    setEdges(eds => eds.filter(e => e.source !== selectedNode.id && e.target !== selectedNode.id));
                                    setSelectedNode(null);
                                }}
                                className="hfl-btn-danger text-xs w-full"
                            >
                                Delete Node
                            </button>
                        </div>
                    )}

                    {/* Flow list */}
                    <div className="border-t border-hfl-border mt-2 p-2">
                        <div className="text-xs text-hfl-text-dim uppercase tracking-wider px-1 mb-1">Saved Flows</div>
                        {flows.map(f => (
                            <a
                                key={f.id}
                                href={`/automation?flow=${f.id}`}
                                className={`block px-2 py-1.5 rounded text-xs transition-colors ${
                                    current_flow?.id === f.id ? 'bg-hfl-dark-lighter text-hfl-green' : 'text-hfl-text-dim hover:text-hfl-text'
                                }`}
                            >
                                <div className="flex justify-between items-center">
                                    <span>{f.name}</span>
                                    <span className={`w-1.5 h-1.5 rounded-full ${f.enabled ? 'bg-hfl-green' : 'bg-gray-600'}`} />
                                </div>
                            </a>
                        ))}
                    </div>
                </div>

                {/* Flow canvas */}
                <div className="relative">
                    <ReactFlow
                        nodes={nodes}
                        edges={edges}
                        onNodesChange={onNodesChange}
                        onEdgesChange={onEdgesChange}
                        onConnect={onConnect}
                        onNodeClick={onNodeClick}
                        nodeTypes={nodeTypes}
                        fitView
                        style={{ background: '#0a0a0a' }}
                    >
                        <Background color="#1a1a1a" gap={20} />
                        <Controls
                            style={{ background: '#111', border: '1px solid #333', borderRadius: '6px' }}
                        />
                        <MiniMap
                            nodeStrokeColor="#39FF14"
                            nodeColor="#111"
                            maskColor="rgba(0,0,0,0.7)"
                            style={{ background: '#0a0a0a', border: '1px solid #333' }}
                        />
                        <Panel position="top-left">
                            <div className="flex gap-2 items-center">
                                <input
                                    className="hfl-input text-sm"
                                    value={flowName}
                                    onChange={e => setFlowName(e.target.value)}
                                    placeholder="Flow name"
                                />
                                <button onClick={saveFlow} className="hfl-btn-primary text-sm">Save</button>
                                {current_flow?.id && (
                                    <button onClick={deleteFlow} className="hfl-btn-danger text-sm">Delete</button>
                                )}
                            </div>
                        </Panel>
                        <Panel position="top-right">
                            <div className="text-xs text-hfl-text-dim bg-[#111] px-3 py-1.5 rounded border border-hfl-border">
                                Nodes: {nodes.length} · Edges: {edges.length}
                            </div>
                        </Panel>
                    </ReactFlow>
                </div>
            </div>
        </AppLayout>
    );
}
