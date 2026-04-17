interface Props {
    label: string;
    value: string | number;
    subValue?: string;
    icon?: string;
    trend?: 'up' | 'down' | 'stable';
    color?: string;
}

export default function StatCard({ label, value, subValue, icon, trend, color = 'hfl-green' }: Props) {
    return (
        <div className="hfl-card flex items-start gap-3">
            {icon && (
                <div className={`text-2xl text-${color}`}>{icon}</div>
            )}
            <div className="flex-1 min-w-0">
                <div className="text-hfl-text-dim text-xs uppercase tracking-wider mb-1">
                    {label}
                </div>
                <div className={`text-2xl font-bold font-mono text-${color}`}>
                    {value}
                </div>
                {subValue && (
                    <div className="text-xs text-hfl-text-dim mt-0.5">{subValue}</div>
                )}
            </div>
            {trend && (
                <div className={`text-sm ${trend === 'up' ? 'text-hfl-green' : trend === 'down' ? 'text-hfl-red' : 'text-hfl-text-dim'}`}>
                    {trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→'}
                </div>
            )}
        </div>
    );
}
