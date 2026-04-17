<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" class="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title inertia>{{ config('app.name', 'HFL Panel') }}</title>
    <link rel="preconnect" href="https://fonts.bunny.net">
    <link href="https://fonts.bunny.net/css?family=jetbrains-mono:400,500,600,700" rel="stylesheet" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg">
    @routes
    <link rel="stylesheet" href="{{ mix('css/app.css') }}">
    @inertiaHead
</head>
<body class="font-mono antialiased bg-[#0a0a0a] text-[#e0e0e0]">
    @inertia
    <script src="{{ mix('js/app.js') }}" defer></script>
</body>
</html>
