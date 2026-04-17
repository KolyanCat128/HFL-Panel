<?php

namespace App\Services;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;

class BackendApiClient
{
    private string $baseUrl;
    private ?string $token;

    public function __construct()
    {
        $this->baseUrl = rtrim(config('hfl.backend_url', 'http://localhost:8080'), '/');
        $this->token = session('backend_token');
    }

    public function get(string $path, array $query = []): array
    {
        $response = $this->client()->get($this->baseUrl . $path, $query);
        return $response->json() ?? [];
    }

    public function post(string $path, array $data = []): array
    {
        $response = $this->client()->post($this->baseUrl . $path, $data);
        return $response->json() ?? [];
    }

    public function put(string $path, array $data = []): array
    {
        $response = $this->client()->put($this->baseUrl . $path, $data);
        return $response->json() ?? [];
    }

    public function delete(string $path): array
    {
        $response = $this->client()->delete($this->baseUrl . $path);
        return $response->json() ?? [];
    }

    private function client(): PendingRequest
    {
        $client = Http::timeout(30)
            ->acceptJson()
            ->asJson();

        if ($this->token) {
            $client = $client->withToken($this->token);
        }

        return $client;
    }

    public function setToken(string $token): void
    {
        $this->token = $token;
        session(['backend_token' => $token]);
    }
}
