<?php

namespace App\Http\Controllers;

use App\Services\BackendApiClient;
use Inertia\Inertia;
use Inertia\Response;

class BillingController extends Controller
{
    public function __construct(private readonly BackendApiClient $api) {}

    public function index(): Response
    {
        $summary = $this->api->get('/api/v1/billing/summary');
        return Inertia::render('Billing/Index', [
            'summary' => $summary['data'] ?? [],
        ]);
    }

    public function invoices(): Response
    {
        $invoices = $this->api->get('/api/v1/billing/invoices');
        return Inertia::render('Billing/Invoices', [
            'invoices' => $invoices['data'] ?? [],
        ]);
    }

    public function plans(): Response
    {
        $plans = $this->api->get('/api/v1/billing/plans');
        return Inertia::render('Billing/Plans', [
            'plans' => $plans['data'] ?? [],
        ]);
    }
}
