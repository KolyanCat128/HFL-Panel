<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(Request $request): Response
    {
        $params = $request->only(['page', 'size', 'search', 'role']);
        $users = $this->api->get('/api/v1/users', $params);
        return Inertia::render('Users/Index', [
            'users' => $users['data'] ?? [],
            'pagination' => $users['pagination'] ?? null,
            'filters' => $params,
        ]);
    }

    public function show(string $user): Response
    {
        $data = $this->api->get("/api/v1/users/{$user}");
        return Inertia::render('Users/Show', [
            'user' => $data['data'] ?? null,
        ]);
    }

    public function update(Request $request, string $user)
    {
        $validated = $request->validate([
            'username' => 'sometimes|string|max:255',
            'email' => 'sometimes|email',
            'role' => 'sometimes|in:ADMIN,OPERATOR,BILLING,SUPPORT,USER',
            'status' => 'sometimes|in:ACTIVE,SUSPENDED,LOCKED',
        ]);
        $this->api->put("/api/v1/users/{$user}", $validated);
        return back()->with('success', 'User updated');
    }

    public function destroy(string $user)
    {
        $this->api->delete("/api/v1/users/{$user}");
        return redirect()->route('users.index')->with('success', 'User deleted');
    }
}
