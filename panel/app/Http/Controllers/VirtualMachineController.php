<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VirtualMachineController extends Controller
{
    public function __construct(
        private readonly BackendApiClient $api,
    ) {}

    public function index(Request $request): Response
    {
        $params = $request->only(['page', 'size', 'search', 'status']);
        $vms = $this->api->get('/api/v1/vms', $params);

        return Inertia::render('VMs/Index', [
            'vms' => $vms['data'] ?? [],
            'pagination' => $vms['pagination'] ?? null,
            'filters' => $params,
        ]);
    }

    public function create(): Response
    {
        $nodes = $this->api->get('/api/v1/vms/nodes');
        return Inertia::render('VMs/Create', [
            'nodes' => $nodes['data'] ?? [],
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'node_id' => 'required|string',
            'os_template' => 'required|string',
            'cpus' => 'required|integer|min:1|max:128',
            'memory_mb' => 'required|integer|min:256|max:524288',
            'disk_gb' => 'required|integer|min:1|max:10240',
            'network_mode' => 'required|in:bridge,nat,none',
        ]);

        $this->api->post('/api/v1/vms', $validated);
        return redirect()->route('vms.index')->with('success', 'VM created');
    }

    public function show(string $vm): Response
    {
        $data = $this->api->get("/api/v1/vms/{$vm}");
        return Inertia::render('VMs/Show', [
            'vm' => $data['data'] ?? null,
        ]);
    }

    public function start(string $vm)
    {
        $this->api->post("/api/v1/vms/{$vm}/start");
        return back()->with('success', 'VM starting');
    }

    public function stop(string $vm)
    {
        $this->api->post("/api/v1/vms/{$vm}/stop");
        return back()->with('success', 'VM stopping');
    }

    public function restart(string $vm)
    {
        $this->api->post("/api/v1/vms/{$vm}/stop");
        $this->api->post("/api/v1/vms/{$vm}/start");
        return back()->with('success', 'VM restarting');
    }

    public function console(string $vm): Response
    {
        $data = $this->api->get("/api/v1/vms/{$vm}");
        return Inertia::render('VMs/Console', [
            'vm' => $data['data'] ?? null,
        ]);
    }

    public function snapshot(Request $request, string $vm)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
        ]);
        $this->api->post("/api/v1/vms/{$vm}/snapshots", $validated);
        return back()->with('success', 'Snapshot created');
    }

    public function destroy(string $vm)
    {
        $this->api->delete("/api/v1/vms/{$vm}");
        return redirect()->route('vms.index')->with('success', 'VM deleted');
    }
}
