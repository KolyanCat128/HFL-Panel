import AppLayout from '@/Layouts/AppLayout';
import StatCard from '@/Components/StatCard';
import MetricChart from '@/Components/MetricChart';
import { t } from '@/i18n';
import type { DashboardStats } from '@/types';

interface Props {
    stats: DashboardStats;
}

export default function Dashboard({ stats }: Props) {
    // Generate mock time series for charts
    const timeLabels = Array.from({ length: 60 }, (_, i) => {
        const d = new Date(Date.now() - (59 - i) * 60000);
        return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    });

    const cpuData = timeLabels.map((time, i) => ({
        time,
        value: Math.max(0, (stats?.cpu_usage ?? 30) + (Math.random() - 0.5) * 20),
    }));

    const memData = timeLabels.map((time) => ({
        time,
        value: Math.max(0, (stats?.memory_usage ?? 50) + (Math.random() - 0.5) * 10),
    }));

    return (
        <AppLayout title={t('dashboard.title')}>
            {/* Stats grid */}
            <div className="grid grid-cols-4 gap-4 mb-6">
                <StatCard
                    label={t('dashboard.totalVMs')}
                    value={stats?.total_vms ?? 0}
                    subValue={`${stats?.running_vms ?? 0} running`}
                    icon="▣"
                />
                <StatCard
                    label={t('dashboard.totalServers')}
                    value={stats?.total_servers ?? 0}
                    subValue={`${stats?.running_servers ?? 0} running`}
                    icon="▶"
                />
                <StatCard
                    label="Nodes"
                    value={`${stats?.online_nodes ?? 0}/${stats?.total_nodes ?? 0}`}
                    subValue="online"
                    icon="◎"
                />
                <StatCard
                    label={t('dashboard.activeAlerts')}
                    value={stats?.active_alerts ?? 0}
                    icon="⚠"
                    color={stats?.active_alerts > 0 ? 'hfl-red' : 'hfl-green'}
                />
            </div>

            {/* Resource usage gauges */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="hfl-card">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-hfl-text-dim">{t('dashboard.cpuUsage')}</span>
                        <span className="font-mono text-hfl-green">
                            {(stats?.cpu_usage ?? 0).toFixed(1)}%
                        </span>
                    </div>
                    <div className="h-2 bg-hfl-dark-2 rounded overflow-hidden">
                        <div
                            className="h-full bg-hfl-green rounded transition-all"
                            style={{ width: `${stats?.cpu_usage ?? 0}%` }}
                        />
                    </div>
                </div>
                <div className="hfl-card">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-hfl-text-dim">{t('dashboard.memoryUsage')}</span>
                        <span className="font-mono text-hfl-blue">
                            {(stats?.memory_usage ?? 0).toFixed(1)}%
                        </span>
                    </div>
                    <div className="h-2 bg-hfl-dark-2 rounded overflow-hidden">
                        <div
                            className="h-full bg-hfl-blue rounded transition-all"
                            style={{ width: `${stats?.memory_usage ?? 0}%` }}
                        />
                    </div>
                </div>
                <div className="hfl-card">
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-hfl-text-dim">{t('dashboard.diskUsage')}</span>
                        <span className="font-mono text-hfl-yellow">
                            {(stats?.disk_usage ?? 0).toFixed(1)}%
                        </span>
                    </div>
                    <div className="h-2 bg-hfl-dark-2 rounded overflow-hidden">
                        <div
                            className="h-full bg-hfl-yellow rounded transition-all"
                            style={{ width: `${stats?.disk_usage ?? 0}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-2 gap-4">
                <div className="hfl-card">
                    <MetricChart title="CPU Usage" data={cpuData} color="#39FF14" />
                </div>
                <div className="hfl-card">
                    <MetricChart title="Memory Usage" data={memData} color="#3399ff" />
                </div>
            </div>
        </AppLayout>
    );
}
