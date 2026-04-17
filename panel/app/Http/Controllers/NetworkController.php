<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Inertia\Inertia;
use Inertia\Response;

class NetworkController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(): Response
    {
        $networks = $this->api->get('/api/v1/networks');
        return Inertia::render('Network/Index', [
            'networks' => $networks['data'] ?? [],
        ]);
    }

    public function topology(): Response
    {
        $topology = $this->api->get('/api/v1/networks/topology');
        return Inertia::render('Network/Topology', [
            'topology' => $topology['data'] ?? [],
        ]);
    }

    public function dns(): Response
    {
        $zones = $this->api->get('/api/v1/dns/zones');
        return Inertia::render('Network/DNS', [
            'zones' => $zones['data'] ?? [],
        ]);
    }

    public function dhcp(): Response
    {
        $pools = $this->api->get('/api/v1/dhcp/pools');
        return Inertia::render('Network/DHCP', [
            'pools' => $pools['data'] ?? [],
        ]);
    }
}
