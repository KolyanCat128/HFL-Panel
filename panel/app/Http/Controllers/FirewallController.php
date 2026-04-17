<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FirewallController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(): Response
    {
        $policies = $this->api->get('/api/v1/firewall/policies');
        return Inertia::render('Firewall/Index', [
            'policies' => $policies['data'] ?? [],
        ]);
    }

    public function policies(): Response
    {
        $policies = $this->api->get('/api/v1/firewall/policies');
        return Inertia::render('Firewall/Policies', [
            'policies' => $policies['data'] ?? [],
        ]);
    }

    public function storePolicy(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'default_action' => 'required|in:ACCEPT,DROP,REJECT',
        ]);
        $this->api->post('/api/v1/firewall/policies', $validated);
        return back()->with('success', 'Policy created');
    }

    public function rules(Request $request): Response
    {
        $policyId = $request->query('policy_id');
        $rules = $this->api->get("/api/v1/firewall/policies/{$policyId}/rules");
        return Inertia::render('Firewall/Rules', [
            'rules' => $rules['data'] ?? [],
            'policyId' => $policyId,
        ]);
    }

    public function storeRule(Request $request)
    {
        $validated = $request->validate([
            'policy_id' => 'required|string',
            'name' => 'required|string|max:255',
            'protocol' => 'required|in:TCP,UDP,ICMP,ANY',
            'source' => 'nullable|string',
            'destination' => 'nullable|string',
            'port' => 'nullable|integer|min:1|max:65535',
            'action' => 'required|in:ACCEPT,DROP,REJECT,LOG',
            'priority' => 'required|integer|min:0',
        ]);
        $this->api->post("/api/v1/firewall/policies/{$validated['policy_id']}/rules", $validated);
        return back()->with('success', 'Rule created');
    }

    public function destroyRule(string $rule)
    {
        $this->api->delete("/api/v1/firewall/rules/{$rule}");
        return back()->with('success', 'Rule deleted');
    }
}
