import { useState } from 'react';
import { router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import type { BillingPlan } from '@/types';

interface Props {
    plans: BillingPlan[];
    current_plan_id?: number;
}

export default function Plans({ plans, current_plan_id }: Props) {
    const [period, setPeriod] = useState<'monthly' | 'yearly'>('monthly');

    const grouped = {
        vps: plans.filter(p => p.type === 'vps'),
        dedicated: plans.filter(p => p.type === 'dedicated'),
        gameserver: plans.filter(p => p.type === 'gameserver'),
        colocation: plans.filter(p => p.type === 'colocation'),
    };

    const subscribe = (planId: number) => {
        router.post('/billing/subscribe', { plan_id: planId, period });
    };

    const PlanCard = ({ plan }: { plan: BillingPlan }) => {
        const isCurrent = plan.id === current_plan_id;
        const price = period === 'yearly' ? plan.price * 10 : plan.price;

        return (
            <div className={`hfl-card relative ${isCurrent ? 'ring-2 ring-hfl-green' : ''}`}>
                {isCurrent && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-hfl-green text-black text-xs px-3 py-0.5 rounded-full font-bold">
                        CURRENT
                    </div>
                )}
                <h3 className="text-lg font-bold text-hfl-text">{plan.name}</h3>
                <p className="text-sm text-hfl-text-dim mt-1">{plan.description}</p>

                <div className="mt-4">
                    <span className="text-3xl font-bold font-mono text-hfl-green">${price.toFixed(2)}</span>
                    <span className="text-hfl-text-dim text-sm">/{period === 'yearly' ? 'yr' : 'mo'}</span>
                    {period === 'yearly' && (
                        <div className="text-xs text-green-400 mt-1">Save 2 months!</div>
                    )}
                </div>

                <ul className="mt-4 space-y-2">
                    {plan.features && Object.entries(plan.features).map(([k, v]) => (
                        <li key={k} className="flex items-center gap-2 text-sm">
                            <span className="text-hfl-green text-xs">●</span>
                            <span className="text-hfl-text-dim">{k}:</span>
                            <span className="text-hfl-text font-mono">{String(v)}</span>
                        </li>
                    ))}
                </ul>

                <div className="mt-6">
                    {isCurrent ? (
                        <button disabled className="w-full py-2 rounded bg-hfl-dark-lighter text-hfl-text-dim cursor-not-allowed text-sm">
                            Current Plan
                        </button>
                    ) : (
                        <button
                            onClick={() => subscribe(plan.id)}
                            className="w-full hfl-btn-primary py-2 text-sm"
                        >
                            {current_plan_id ? 'Switch to Plan' : 'Subscribe'}
                        </button>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout title="Billing Plans">
            <div className="space-y-6">
                <div className="flex justify-center">
                    <div className="bg-hfl-dark-lighter rounded-lg p-1 flex gap-1">
                        <button
                            onClick={() => setPeriod('monthly')}
                            className={`px-4 py-1.5 rounded text-sm transition-colors ${
                                period === 'monthly' ? 'bg-hfl-green text-black font-bold' : 'text-hfl-text-dim'
                            }`}
                        >
                            Monthly
                        </button>
                        <button
                            onClick={() => setPeriod('yearly')}
                            className={`px-4 py-1.5 rounded text-sm transition-colors ${
                                period === 'yearly' ? 'bg-hfl-green text-black font-bold' : 'text-hfl-text-dim'
                            }`}
                        >
                            Yearly (Save 17%)
                        </button>
                    </div>
                </div>

                {Object.entries(grouped).map(([type, typePlans]) => typePlans.length > 0 && (
                    <div key={type}>
                        <h2 className="text-lg font-bold text-hfl-text mb-3 uppercase tracking-wider">
                            {type === 'vps' ? 'VPS' : type === 'gameserver' ? 'Game Servers' : type.charAt(0).toUpperCase() + type.slice(1)}
                        </h2>
                        <div className="grid grid-cols-3 gap-4">
                            {typePlans.map(plan => <PlanCard key={plan.id} plan={plan} />)}
                        </div>
                    </div>
                ))}
            </div>
        </AppLayout>
    );
}
