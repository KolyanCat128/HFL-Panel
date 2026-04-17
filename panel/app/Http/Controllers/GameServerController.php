<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GameServerController extends Controller
{
    public function __construct(
        private readonly BackendApiClient $api,
    ) {}

    public function index(Request $request): Response
    {
        $params = $request->only(['page', 'size', 'search', 'status', 'game']);
        $servers = $this->api->get('/api/v1/game-servers', $params);

        return Inertia::render('GameServers/Index', [
            'servers' => $servers['data'] ?? [],
            'pagination' => $servers['pagination'] ?? null,
            'filters' => $params,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('GameServers/Create');
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'game' => 'required|string',
            'slots' => 'required|integer|min:2|max:128',
            'map' => 'nullable|string',
            'tickrate' => 'nullable|integer|in:64,128',
        ]);

        $this->api->post('/api/v1/game-servers', $validated);
        return redirect()->route('game-servers.index')->with('success', 'Server created');
    }

    public function show(string $server): Response
    {
        $data = $this->api->get("/api/v1/game-servers/{$server}");
        return Inertia::render('GameServers/Show', [
            'server' => $data['data'] ?? null,
        ]);
    }

    public function start(string $server)
    {
        $this->api->post("/api/v1/game-servers/{$server}/start");
        return back()->with('success', 'Server starting');
    }

    public function stop(string $server)
    {
        $this->api->post("/api/v1/game-servers/{$server}/stop");
        return back()->with('success', 'Server stopping');
    }

    public function restart(string $server)
    {
        $this->api->post("/api/v1/game-servers/{$server}/restart");
        return back()->with('success', 'Server restarting');
    }

    public function rcon(Request $request, string $server)
    {
        $validated = $request->validate([
            'command' => 'required|string|max:1000',
        ]);

        $result = $this->api->post("/api/v1/game-servers/{$server}/rcon", $validated);
        return back()->with('rcon_response', $result['data'] ?? '');
    }

    public function console(string $server): Response
    {
        $data = $this->api->get("/api/v1/game-servers/{$server}");
        return Inertia::render('GameServers/Console', [
            'server' => $data['data'] ?? null,
        ]);
    }

    public function destroy(string $server)
    {
        $this->api->delete("/api/v1/game-servers/{$server}");
        return redirect()->route('game-servers.index')->with('success', 'Server deleted');
    }
}
