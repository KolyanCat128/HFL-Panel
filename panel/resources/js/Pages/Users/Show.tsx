import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { User } from '@/types';

interface Props {
    user: User & {
        organization?: string;
        vms_count?: number;
        servers_count?: number;
        balance?: number;
        last_login_at?: string;
        last_login_ip?: string;
        notes?: string;
    };
}

export default function UserShow({ user }: Props) {
    const [form, setForm] = useState({
        name: user.name,
        email: user.email,
        role: user.role ?? 'user',
        notes: user.notes ?? '',
    });

    const save = (e: React.FormEvent) => {
        e.preventDefault();
        router.put(`/users/${user.id}`, form);
    };

    const resetPassword = () => {
        router.post(`/users/${user.id}/reset-password`);
    };

    const disable2fa = () => {
        router.post(`/users/${user.id}/disable-2fa`);
    };

    const deleteUser = () => {
        if (confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
            router.delete(`/users/${user.id}`);
        }
    };

    return (
        <AppLayout title={`User: ${user.name}`}>
            <div className="grid grid-cols-[1fr_300px] gap-4">
                <div className="space-y-4">
                    {/* Edit form */}
                    <form onSubmit={save} className="hfl-card space-y-4">
                        <h3 className="text-sm font-medium border-b border-hfl-border pb-2">User Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs text-hfl-text-dim">Name</label>
                                <input className="hfl-input w-full" value={form.name}
                                    onChange={e => setForm({ ...form, name: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs text-hfl-text-dim">Email</label>
                                <input className="hfl-input w-full" type="email" value={form.email}
                                    onChange={e => setForm({ ...form, email: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-xs text-hfl-text-dim">Role</label>
                                <select className="hfl-select w-full" value={form.role}
                                    onChange={e => setForm({ ...form, role: e.target.value })}>
                                    <option value="user">User</option>
                                    <option value="reseller">Reseller</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="text-xs text-hfl-text-dim">Admin Notes</label>
                            <textarea className="hfl-input w-full h-24 resize-none" value={form.notes}
                                onChange={e => setForm({ ...form, notes: e.target.value })} />
                        </div>
                        <div className="flex justify-end">
                            <button type="submit" className="hfl-btn-primary text-sm">Save Changes</button>
                        </div>
                    </form>

                    {/* Actions */}
                    <div className="hfl-card space-y-3">
                        <h3 className="text-sm font-medium border-b border-hfl-border pb-2">Actions</h3>
                        <div className="flex flex-wrap gap-2">
                            <button onClick={resetPassword} className="hfl-btn-secondary text-sm">
                                Reset Password
                            </button>
                            {user.two_factor_enabled && (
                                <button onClick={disable2fa} className="hfl-btn-secondary text-sm">
                                    Disable 2FA
                                </button>
                            )}
                            <button
                                onClick={() => router.post(`/users/${user.id}/impersonate`)}
                                className="hfl-btn-secondary text-sm"
                            >
                                Login as User
                            </button>
                            <button onClick={deleteUser} className="hfl-btn-danger text-sm">
                                Delete User
                            </button>
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <div className="space-y-4">
                    <div className="hfl-card text-center">
                        <div className="w-16 h-16 rounded-full bg-hfl-dark-lighter flex items-center justify-center text-hfl-green text-2xl font-bold mx-auto">
                            {user.name.charAt(0).toUpperCase()}
                        </div>
                        <h3 className="font-bold text-hfl-text mt-2">{user.name}</h3>
                        <div className="text-sm text-hfl-text-dim font-mono">{user.email}</div>
                        <div className="mt-2">
                            <span className={`text-xs px-2 py-0.5 rounded ${
                                user.role === 'admin' ? 'bg-red-900/50 text-red-400' :
                                user.role === 'reseller' ? 'bg-purple-900/50 text-purple-400' :
                                'bg-hfl-dark-lighter text-hfl-text-dim'
                            }`}>
                                {user.role}
                            </span>
                        </div>
                    </div>

                    <div className="hfl-card space-y-2 text-sm">
                        <h4 className="text-xs text-hfl-text-dim uppercase tracking-wider">Statistics</h4>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">VMs</span>
                            <span className="font-mono text-hfl-green">{user.vms_count ?? 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">Game Servers</span>
                            <span className="font-mono text-hfl-green">{user.servers_count ?? 0}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">Balance</span>
                            <span className="font-mono text-hfl-green">${(user.balance ?? 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">2FA</span>
                            <span className={user.two_factor_enabled ? 'text-green-400' : 'text-red-400'}>
                                {user.two_factor_enabled ? 'Enabled' : 'Disabled'}
                            </span>
                        </div>
                    </div>

                    <div className="hfl-card space-y-2 text-sm">
                        <h4 className="text-xs text-hfl-text-dim uppercase tracking-wider">Login Info</h4>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">Last Login</span>
                            <span className="text-xs">{user.last_login_at ? new Date(user.last_login_at).toLocaleString() : 'Never'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">Last IP</span>
                            <span className="font-mono text-xs">{user.last_login_ip ?? '—'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-hfl-text-dim">Created</span>
                            <span className="text-xs">{user.created_at ? new Date(user.created_at).toLocaleString() : '—'}</span>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
