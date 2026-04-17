import { clsx } from 'clsx';

interface Props {
    status: string;
    size?: 'sm' | 'md';
}

const statusColors: Record<string, string> = {
    RUNNING: 'bg-hfl-green/20 text-hfl-green border-hfl-green/30',
    ONLINE: 'bg-hfl-green/20 text-hfl-green border-hfl-green/30',
    ACTIVE: 'bg-hfl-green/20 text-hfl-green border-hfl-green/30',
    PAID: 'bg-hfl-green/20 text-hfl-green border-hfl-green/30',
    STOPPED: 'bg-hfl-text-dim/20 text-hfl-text-dim border-hfl-text-dim/30',
    OFFLINE: 'bg-hfl-text-dim/20 text-hfl-text-dim border-hfl-text-dim/30',
    CREATING: 'bg-hfl-blue/20 text-hfl-blue border-hfl-blue/30',
    INSTALLING: 'bg-hfl-blue/20 text-hfl-blue border-hfl-blue/30',
    MIGRATING: 'bg-hfl-yellow/20 text-hfl-yellow border-hfl-yellow/30',
    UPDATING: 'bg-hfl-yellow/20 text-hfl-yellow border-hfl-yellow/30',
    PENDING: 'bg-hfl-yellow/20 text-hfl-yellow border-hfl-yellow/30',
    MAINTENANCE: 'bg-hfl-yellow/20 text-hfl-yellow border-hfl-yellow/30',
    ERROR: 'bg-hfl-red/20 text-hfl-red border-hfl-red/30',
    SUSPENDED: 'bg-hfl-red/20 text-hfl-red border-hfl-red/30',
    OVERDUE: 'bg-hfl-red/20 text-hfl-red border-hfl-red/30',
    PAUSED: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
};

export default function StatusBadge({ status, size = 'sm' }: Props) {
    const colorClass = statusColors[status] ?? 'bg-hfl-dark-4 text-hfl-text-dim border-hfl-border';

    return (
        <span
            className={clsx(
                'inline-flex items-center border rounded font-mono uppercase',
                colorClass,
                size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
            )}
        >
            <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5" />
            {status}
        </span>
    );
}
