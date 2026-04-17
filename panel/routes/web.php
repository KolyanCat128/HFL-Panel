<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\VirtualMachineController;
use App\Http\Controllers\GameServerController;
use App\Http\Controllers\FirewallController;
use App\Http\Controllers\MonitoringController;
use App\Http\Controllers\BillingController;
use App\Http\Controllers\NetworkController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\SettingsController;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');

    // Virtual Machines
    Route::prefix('vms')->name('vms.')->group(function () {
        Route::get('/', [VirtualMachineController::class, 'index'])->name('index');
        Route::get('/create', [VirtualMachineController::class, 'create'])->name('create');
        Route::post('/', [VirtualMachineController::class, 'store'])->name('store');
        Route::get('/{vm}', [VirtualMachineController::class, 'show'])->name('show');
        Route::post('/{vm}/start', [VirtualMachineController::class, 'start'])->name('start');
        Route::post('/{vm}/stop', [VirtualMachineController::class, 'stop'])->name('stop');
        Route::post('/{vm}/restart', [VirtualMachineController::class, 'restart'])->name('restart');
        Route::get('/{vm}/console', [VirtualMachineController::class, 'console'])->name('console');
        Route::post('/{vm}/snapshot', [VirtualMachineController::class, 'snapshot'])->name('snapshot');
        Route::delete('/{vm}', [VirtualMachineController::class, 'destroy'])->name('destroy');
    });

    // Game Servers
    Route::prefix('game-servers')->name('game-servers.')->group(function () {
        Route::get('/', [GameServerController::class, 'index'])->name('index');
        Route::get('/create', [GameServerController::class, 'create'])->name('create');
        Route::post('/', [GameServerController::class, 'store'])->name('store');
        Route::get('/{server}', [GameServerController::class, 'show'])->name('show');
        Route::post('/{server}/start', [GameServerController::class, 'start'])->name('start');
        Route::post('/{server}/stop', [GameServerController::class, 'stop'])->name('stop');
        Route::post('/{server}/restart', [GameServerController::class, 'restart'])->name('restart');
        Route::post('/{server}/rcon', [GameServerController::class, 'rcon'])->name('rcon');
        Route::get('/{server}/console', [GameServerController::class, 'console'])->name('console');
        Route::delete('/{server}', [GameServerController::class, 'destroy'])->name('destroy');
    });

    // Firewall
    Route::prefix('firewall')->name('firewall.')->group(function () {
        Route::get('/', [FirewallController::class, 'index'])->name('index');
        Route::get('/policies', [FirewallController::class, 'policies'])->name('policies');
        Route::post('/policies', [FirewallController::class, 'storePolicy'])->name('policies.store');
        Route::get('/rules', [FirewallController::class, 'rules'])->name('rules');
        Route::post('/rules', [FirewallController::class, 'storeRule'])->name('rules.store');
        Route::delete('/rules/{rule}', [FirewallController::class, 'destroyRule'])->name('rules.destroy');
    });

    // Monitoring
    Route::prefix('monitoring')->name('monitoring.')->group(function () {
        Route::get('/', [MonitoringController::class, 'index'])->name('index');
        Route::get('/nodes', [MonitoringController::class, 'nodes'])->name('nodes');
        Route::get('/alerts', [MonitoringController::class, 'alerts'])->name('alerts');
        Route::get('/logs', [MonitoringController::class, 'logs'])->name('logs');
    });

    // Billing
    Route::prefix('billing')->name('billing.')->group(function () {
        Route::get('/', [BillingController::class, 'index'])->name('index');
        Route::get('/invoices', [BillingController::class, 'invoices'])->name('invoices');
        Route::get('/plans', [BillingController::class, 'plans'])->name('plans');
    });

    // Network / IPAM
    Route::prefix('network')->name('network.')->group(function () {
        Route::get('/', [NetworkController::class, 'index'])->name('index');
        Route::get('/topology', [NetworkController::class, 'topology'])->name('topology');
        Route::get('/dns', [NetworkController::class, 'dns'])->name('dns');
        Route::get('/dhcp', [NetworkController::class, 'dhcp'])->name('dhcp');
    });

    // Users (admin)
    Route::prefix('users')->name('users.')->middleware('can:manage-users')->group(function () {
        Route::get('/', [UserController::class, 'index'])->name('index');
        Route::get('/{user}', [UserController::class, 'show'])->name('show');
        Route::put('/{user}', [UserController::class, 'update'])->name('update');
        Route::delete('/{user}', [UserController::class, 'destroy'])->name('destroy');
    });

    // Settings
    Route::prefix('settings')->name('settings.')->group(function () {
        Route::get('/', [SettingsController::class, 'index'])->name('index');
        Route::put('/profile', [SettingsController::class, 'updateProfile'])->name('profile');
        Route::put('/security', [SettingsController::class, 'updateSecurity'])->name('security');
        Route::get('/audit-log', [SettingsController::class, 'auditLog'])->name('audit-log');
    });
});

require __DIR__ . '/auth.php';
