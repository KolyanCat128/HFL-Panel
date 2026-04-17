import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { Alert, Pagination } from '@/types';
import Paginator from '@/Components/Paginator';

interface Props {
    alerts: Pagination<Alert>;
    filter: string;
}

export default function MonitoringAlerts({ alerts, filter }: Props) {
    const [selected, setSelected] = useState<Set<number>>(new Set());

    const severityColors: Record<string, string> = {
        critical: 'bg-red-900/50 text-red-400 border-red-700',
        warning: 'bg-yellow-900/50 text-yellow-400 border-yellow-700',
        info: 'bg-blue-900/50 text-blue-400 border-blue-700',
    };

    const toggleSelect = (id: number) => {
        const next = new Set(selected);
        if (next.has(id)) next.delete(id); else next.add(id);
        setSelected(next);
    };

    const selectAll = () => {
        if (selected.size === alerts.data.length) setSelected(new Set());
        else setSelected(new Set(alerts.data.map(a => a.id)));
    };

    const acknowledge = () => {
        router.post('/monitoring/alerts/acknowledge', { ids: Array.from(selected) });
        setSelected(new Set());
    };

    const resolve = () => {
        router.post('/monitoring/alerts/resolve', { ids: Array.from(selected) });
        setSelected(new Set());
    };

    const filters = ['active', 'acknowledged', 'resolved', 'all'];

    return (
        <AppLayout title="Alerts">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                        {filters.map(f => (
                            <a
                                key={f}
                                href={`/monitoring/alerts?filter=${f}`}
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                    (filter || 'active') === f
                                        ? 'bg-hfl-green text-black font-bold'
                                        : 'bg-hfl-dark-lighter text-hfl-text-dim'
                                }`}
                            >
                                {f.charAt(0).toUpperCase() + f.slice(1)}
                            </a>
                        ))}
                    </div>
                    {selected.size > 0 && (
                        <div className="flex gap-2">
                            <button onClick={acknowledge} className="hfl-btn-secondary text-sm">
                                Acknowledge ({selected.size})
                            </button>
                            <button onClick={resolve} className="hfl-btn-primary text-sm">
                                Resolve ({selected.size})
                            </button>
                        </div>
                    )}
                </div>

                <div className="space-y-2">
                    {alerts.data.length === 0 ? (
                        <div className="hfl-card text-center py-12">
                            <div className="text-4xl mb-2">✓</div>
                            <p className="text-hfl-text-dim">No alerts to show.</p>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 px-1">
                                <input
                                    type="checkbox"
                                    checked={selected.size === alerts.data.length && alerts.data.length > 0}
                                    onChange={selectAll}
                                    className="accent-hfl-green"
                                />
                                <span className="text-xs text-hfl-text-dim">Select all</span>
                            </div>
                            {alerts.data.map(alert => (
                                <div
                                    key={alert.id}
                                    className={`rounded border p-4 ${severityColors[alert.severity] ?? 'bg-hfl-dark border-hfl-border'}`}
                                >
                                    <div className="flex items-start gap-3">
                                        <input
                                            type="checkbox"
                                            checked={selected.has(alert.id)}
                                            onChange={() => toggleSelect(alert.id)}
                                            className="accent-hfl-green mt-1"
                                        />
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <span className="text-xs font-mono uppercase font-bold">
                                                        {alert.severity}
                                                    </span>
                                                    <h4 className="font-medium mt-0.5">{alert.title}</h4>
                                                </div>
                                                <span className="text-xs opacity-70">
                                                    {new Date(alert.created_at).toLocaleString()}
                                                </span>
                                            </div>
                                            <p className="text-sm mt-1 opacity-80">{alert.message}</p>
                                            <div className="flex gap-3 mt-2 text-xs opacity-60">
                                                {alert.node_name && <span>Node: {alert.node_name}</span>}
                                                {alert.metric && <span>Metric: {alert.metric}</span>}
                                                {alert.threshold && <span>Threshold: {alert.threshold}</span>}
                                                {alert.current_value && <span>Current: {alert.current_value}</span>}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>

                <Paginator pagination={alerts} />
            </div>
        </AppLayout>
    );
}
