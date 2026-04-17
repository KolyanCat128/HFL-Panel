import { useState } from 'react';
import { router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { User } from '@/types';
import { useThemeStore } from '@/stores';

interface Props {
    user: User;
    sessions: Array<{
        id: string;
        ip: string;
        user_agent: string;
        last_active: string;
        is_current: boolean;
    }>;
}

export default function SettingsIndex({ user, sessions }: Props) {
    const { language, setLanguage } = useThemeStore();
    const [tab, setTab] = useState<'profile' | 'security' | 'sessions' | 'api'>('profile');

    const [profile, setProfile] = useState({ name: user.name, email: user.email });
    const [password, setPassword] = useState({ current: '', new_password: '', confirm: '' });
    const [apiKeyName, setApiKeyName] = useState('');
    const [newApiKey, setNewApiKey] = useState('');

    const saveProfile = (e: React.FormEvent) => {
        e.preventDefault();
        router.put('/settings/profile', profile);
    };

    const changePassword = (e: React.FormEvent) => {
        e.preventDefault();
        router.put('/settings/password', password);
        setPassword({ current: '', new_password: '', confirm: '' });
    };

    const enable2fa = () => {
        router.post('/settings/2fa/enable');
    };

    const revokeSession = (id: string) => {
        router.delete(`/settings/sessions/${id}`);
    };

    const createApiKey = (e: React.FormEvent) => {
        e.preventDefault();
        router.post('/settings/api-keys', { name: apiKeyName }, {
            onSuccess: (page: any) => {
                setNewApiKey(page.props?.flash?.api_key ?? '');
                setApiKeyName('');
            },
        });
    };

    return (
        <AppLayout title="Settings">
            <div className="grid grid-cols-[200px_1fr] gap-4">
                <div className="space-y-1">
                    {(['profile', 'security', 'sessions', 'api'] as const).map(t => (
                        <button
                            key={t}
                            onClick={() => setTab(t)}
                            className={`block w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                                tab === t ? 'bg-hfl-dark-lighter text-hfl-green border-l-2 border-hfl-green' : 'text-hfl-text-dim hover:text-hfl-text'
                            }`}
                        >
                            {t === 'api' ? 'API Keys' : t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                    ))}
                </div>

                <div>
                    {tab === 'profile' && (
                        <form onSubmit={saveProfile} className="hfl-card space-y-4">
                            <h3 className="text-sm font-medium border-b border-hfl-border pb-2">Profile</h3>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Name</label>
                                    <input className="hfl-input w-full" value={profile.name}
                                        onChange={e => setProfile({ ...profile, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Email</label>
                                    <input className="hfl-input w-full" type="email" value={profile.email}
                                        onChange={e => setProfile({ ...profile, email: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs text-hfl-text-dim">Language</label>
                                <select className="hfl-select w-full" value={language}
                                    onChange={e => setLanguage(e.target.value as 'en' | 'ru')}>
                                    <option value="en">English</option>
                                    <option value="ru">Русский</option>
                                </select>
                            </div>
                            <div className="flex justify-end">
                                <button type="submit" className="hfl-btn-primary text-sm">Save</button>
                            </div>
                        </form>
                    )}

                    {tab === 'security' && (
                        <div className="space-y-4">
                            <form onSubmit={changePassword} className="hfl-card space-y-4">
                                <h3 className="text-sm font-medium border-b border-hfl-border pb-2">Change Password</h3>
                                <div>
                                    <label className="text-xs text-hfl-text-dim">Current Password</label>
                                    <input className="hfl-input w-full" type="password" value={password.current}
                                        onChange={e => setPassword({ ...password, current: e.target.value })} required />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs text-hfl-text-dim">New Password</label>
                                        <input className="hfl-input w-full" type="password" value={password.new_password}
                                            onChange={e => setPassword({ ...password, new_password: e.target.value })} required />
                                    </div>
                                    <div>
                                        <label className="text-xs text-hfl-text-dim">Confirm</label>
                                        <input className="hfl-input w-full" type="password" value={password.confirm}
                                            onChange={e => setPassword({ ...password, confirm: e.target.value })} required />
                                    </div>
                                </div>
                                <div className="flex justify-end">
                                    <button type="submit" className="hfl-btn-primary text-sm">Change Password</button>
                                </div>
                            </form>

                            <div className="hfl-card space-y-3">
                                <h3 className="text-sm font-medium border-b border-hfl-border pb-2">Two-Factor Auth</h3>
                                <div className="flex justify-between items-center">
                                    <div>
                                        <span className="text-sm">Status: </span>
                                        <span className={`text-sm font-bold ${user.two_factor_enabled ? 'text-green-400' : 'text-red-400'}`}>
                                            {user.two_factor_enabled ? 'Enabled' : 'Disabled'}
                                        </span>
                                    </div>
                                    <button onClick={enable2fa} className="hfl-btn-secondary text-sm">
                                        {user.two_factor_enabled ? 'Reconfigure' : 'Enable 2FA'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {tab === 'sessions' && (
                        <div className="hfl-card p-0 overflow-hidden">
                            <div className="px-4 py-3 border-b border-hfl-border">
                                <h3 className="text-sm font-medium">Active Sessions</h3>
                            </div>
                            <div className="divide-y divide-hfl-border">
                                {sessions.map(s => (
                                    <div key={s.id} className="px-4 py-3 flex justify-between items-center">
                                        <div>
                                            <div className="text-sm flex items-center gap-2">
                                                <span className="font-mono">{s.ip}</span>
                                                {s.is_current && (
                                                    <span className="text-xs bg-hfl-green text-black px-1.5 py-0.5 rounded">Current</span>
                                                )}
                                            </div>
                                            <div className="text-xs text-hfl-text-dim mt-0.5">{s.user_agent}</div>
                                            <div className="text-xs text-hfl-text-dim">Last active: {new Date(s.last_active).toLocaleString()}</div>
                                        </div>
                                        {!s.is_current && (
                                            <button onClick={() => revokeSession(s.id)} className="text-red-500 text-sm hover:underline">
                                                Revoke
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {tab === 'api' && (
                        <div className="space-y-4">
                            <form onSubmit={createApiKey} className="hfl-card flex gap-3">
                                <input className="hfl-input flex-1" placeholder="API key name" value={apiKeyName}
                                    onChange={e => setApiKeyName(e.target.value)} required />
                                <button type="submit" className="hfl-btn-primary text-sm">Generate</button>
                            </form>
                            {newApiKey && (
                                <div className="hfl-card bg-green-900/20 border-green-700">
                                    <p className="text-sm text-green-400 mb-2">Copy this key now — it won't be shown again:</p>
                                    <code className="font-mono text-sm text-hfl-green break-all">{newApiKey}</code>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
