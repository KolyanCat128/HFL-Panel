import { useForm } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { t } from '@/i18n';

export default function GameServerCreate() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        game: 'cs2',
        slots: 10,
        map: '',
        tickrate: 128,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/game-servers');
    };

    const gameOptions = [
        { value: 'cs2', label: 'Counter-Strike 2', defaultMap: 'de_dust2' },
        { value: 'minecraft', label: 'Minecraft', defaultMap: 'world' },
        { value: 'rust', label: 'Rust', defaultMap: 'Procedural Map' },
        { value: 'valheim', label: 'Valheim', defaultMap: '' },
        { value: 'ark', label: 'ARK: Survival Evolved', defaultMap: 'TheIsland' },
        { value: 'tf2', label: 'Team Fortress 2', defaultMap: 'cp_dustbowl' },
        { value: 'gmod', label: "Garry's Mod", defaultMap: 'gm_flatgrass' },
        { value: 'terraria', label: 'Terraria', defaultMap: '' },
    ];

    return (
        <AppLayout title={t('gameServer.createNew')}>
            <div className="max-w-2xl">
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">{t('common.name')}</label>
                        <input
                            type="text"
                            className="hfl-input"
                            value={data.name}
                            onChange={(e) => setData('name', e.target.value)}
                            placeholder="My Server"
                        />
                        {errors.name && <p className="text-hfl-red text-xs mt-1">{errors.name}</p>}
                    </div>

                    <div>
                        <label className="block text-sm text-hfl-text-dim mb-1">{t('gameServer.game')}</label>
                        <select
                            className="hfl-select"
                            value={data.game}
                            onChange={(e) => {
                                const game = gameOptions.find(g => g.value === e.target.value);
                                setData({
                                    ...data,
                                    game: e.target.value,
                                    map: game?.defaultMap ?? '',
                                });
                            }}
                        >
                            {gameOptions.map((g) => (
                                <option key={g.value} value={g.value}>{g.label}</option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm text-hfl-text-dim mb-1">{t('gameServer.slots')}</label>
                            <input
                                type="number"
                                className="hfl-input"
                                min={2}
                                max={128}
                                value={data.slots}
                                onChange={(e) => setData('slots', parseInt(e.target.value) || 2)}
                            />
                        </div>
                        <div>
                            <label className="block text-sm text-hfl-text-dim mb-1">{t('gameServer.map')}</label>
                            <input
                                type="text"
                                className="hfl-input"
                                value={data.map}
                                onChange={(e) => setData('map', e.target.value)}
                            />
                        </div>
                        {data.game === 'cs2' && (
                            <div>
                                <label className="block text-sm text-hfl-text-dim mb-1">Tickrate</label>
                                <select
                                    className="hfl-select"
                                    value={data.tickrate}
                                    onChange={(e) => setData('tickrate', parseInt(e.target.value))}
                                >
                                    <option value={64}>64</option>
                                    <option value={128}>128</option>
                                </select>
                            </div>
                        )}
                    </div>

                    <div className="flex gap-2 pt-4">
                        <button type="submit" disabled={processing} className="hfl-btn-primary">
                            {processing ? t('common.loading') : t('common.create')}
                        </button>
                        <a href="/game-servers" className="hfl-btn-secondary">{t('common.cancel')}</a>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
