<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(): Response
    {
        return Inertia::render('Settings/Index');
    }

    public function updateProfile(Request $request)
    {
        $validated = $request->validate([
            'username' => 'sometimes|string|max:255',
            'email' => 'sometimes|email',
            'language' => 'sometimes|in:en,ru',
        ]);
        $this->api->put('/api/v1/auth/profile', $validated);
        return back()->with('success', 'Profile updated');
    }

    public function updateSecurity(Request $request)
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|confirmed',
        ]);
        $this->api->put('/api/v1/auth/password', $validated);
        return back()->with('success', 'Password updated');
    }

    public function auditLog(Request $request): Response
    {
        $params = $request->only(['page', 'size', 'action', 'from', 'to']);
        $logs = $this->api->get('/api/v1/audit-logs', $params);
        return Inertia::render('Settings/AuditLog', [
            'logs' => $logs['data'] ?? [],
            'pagination' => $logs['pagination'] ?? null,
        ]);
    }
}
