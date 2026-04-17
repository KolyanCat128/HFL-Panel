<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MonitoringController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(): Response
    {
        $dashboard = $this->api->get('/api/v1/monitoring/dashboard');
        return Inertia::render('Monitoring/Index', [
            'stats' => $dashboard['data'] ?? [],
        ]);
    }

    public function nodes(): Response
    {
        $nodes = $this->api->get('/api/v1/monitoring/nodes');
        return Inertia::render('Monitoring/Nodes', [
            'nodes' => $nodes['data'] ?? [],
        ]);
    }

    public function alerts(): Response
    {
        $alerts = $this->api->get('/api/v1/monitoring/alerts');
        return Inertia::render('Monitoring/Alerts', [
            'alerts' => $alerts['data'] ?? [],
        ]);
    }

    public function logs(Request $request): Response
    {
        $params = $request->only(['query', 'level', 'from', 'to', 'limit']);
        $logs = $this->api->get('/api/v1/monitoring/logs', $params);
        return Inertia::render('Monitoring/Logs', [
            'logs' => $logs['data'] ?? [],
            'filters' => $params,
        ]);
    }
}
