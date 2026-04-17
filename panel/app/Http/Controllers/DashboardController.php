<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private readonly BackendApiClient $api,
    ) {}

    public function index(): Response
    {
        $dashboard = $this->api->get('/api/v1/monitoring/dashboard');

        return Inertia::render('Dashboard', [
            'stats' => $dashboard['data'] ?? [],
        ]);
    }
}
