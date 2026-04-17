import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { User, Pagination } from '@/types';
import DataTable from '@/Components/DataTable';
import StatusBadge from '@/Components/StatusBadge';
import Paginator from '@/Components/Paginator';

interface Props {
    users: Pagination<User>;
    search?: string;
    role?: string;
}

export default function UsersIndex({ users, search, role }: Props) {
    const [q, setQ] = useState(search ?? '');

    const doSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/users', { search: q, role }, { preserveState: true });
    };

    const columns = [
        { key: 'avatar', header: '', render: (u: User) => (
            <div className="w-8 h-8 rounded bg-hfl-dark-lighter flex items-center justify-center text-hfl-green text-xs font-bold">
                {u.name.charAt(0).toUpperCase()}
            </div>
        )},
        { key: 'name', header: 'Name', render: (u: User) => (
            <div>
                <a href={`/users/${u.id}`} className="text-hfl-text hover:text-hfl-green transition-colors">
                    {u.name}
                </a>
                <div className="text-xs text-hfl-text-dim font-mono">{u.email}</div>
            </div>
        )},
        { key: 'role', header: 'Role', render: (u: User) => (
            <span className={`text-xs px-2 py-0.5 rounded font-mono ${
                u.role === 'admin' ? 'bg-red-900/50 text-red-400' :
                u.role === 'reseller' ? 'bg-purple-900/50 text-purple-400' :
                'bg-hfl-dark-lighter text-hfl-text-dim'
            }`}>
                {u.role}
            </span>
        )},
        { key: 'status', header: 'Status', render: (u: User) => (
            <StatusBadge status={u.status ?? 'active'} />
        )},
        { key: '2fa', header: '2FA', render: (u: User) => (
            <span className={`text-xs ${u.two_factor_enabled ? 'text-green-400' : 'text-hfl-text-dim'}`}>
                {u.two_factor_enabled ? '✓ Enabled' : '✗ Off'}
            </span>
        )},
        { key: 'created_at', header: 'Created', render: (u: User) => (
            <span className="text-sm text-hfl-text-dim">
                {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
            </span>
        )},
        { key: 'actions', header: '', render: (u: User) => (
            <div className="flex gap-2 justify-end">
                <a href={`/users/${u.id}`} className="text-hfl-green text-sm hover:underline">Edit</a>
                <button
                    onClick={() => router.post(`/users/${u.id}/suspend`)}
                    className="text-yellow-500 text-sm hover:underline"
                >
                    Suspend
                </button>
            </div>
        )},
    ];

    const roles = ['all', 'admin', 'reseller', 'user'];

    return (
        <AppLayout title="User Management">
            <div className="space-y-4">
                <div className="flex justify-between items-center">
                    <div className="flex gap-2">
                        {roles.map(r => (
                            <a
                                key={r}
                                href={`/users?role=${r === 'all' ? '' : r}&search=${q}`}
                                className={`px-3 py-1 rounded text-sm transition-colors ${
                                    (role || 'all') === r || (!role && r === 'all')
                                        ? 'bg-hfl-green text-black font-bold'
                                        : 'bg-hfl-dark-lighter text-hfl-text-dim hover:text-hfl-text'
                                }`}
                            >
                                {r.charAt(0).toUpperCase() + r.slice(1)}
                            </a>
                        ))}
                    </div>
                    <div className="flex gap-2">
                        <form onSubmit={doSearch} className="flex gap-2">
                            <input
                                className="hfl-input w-64"
                                placeholder="Search users..."
                                value={q}
                                onChange={e => setQ(e.target.value)}
                            />
                            <button type="submit" className="hfl-btn-secondary text-sm">Search</button>
                        </form>
                        <a href="/users/create" className="hfl-btn-primary text-sm">+ New User</a>
                    </div>
                </div>

                <div className="hfl-card p-0 overflow-hidden">
                    <DataTable columns={columns} data={users.data} keyField="id" />
                </div>

                <Paginator pagination={users} />
            </div>
        </AppLayout>
    );
}
