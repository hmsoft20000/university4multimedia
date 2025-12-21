<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

$app = Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: [
            __DIR__ . '/../routes/web.php',
            __DIR__ . '/../routes/global.php'
        ],
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
        channels: __DIR__ . '/../routes/channels.php',
    )
    ->withBroadcasting(
        channels: __DIR__ . '/../routes/channels.php',
    )->withMiddleware(function (Middleware $middleware) {
        $middleware->web([
            \App\Http\Middleware\DetectRequestType::class,
        ]);
        $middleware->api([
            \App\Http\Middleware\TranslateApiTokenHeader::class,
            \App\Http\Middleware\DetectRequestType::class,
            \App\Http\Middleware\ConvertEmptyStringsAndNullStringsToNull::class,
            \App\Http\Middleware\CustomEnsureFrontendRequestsAreStateful::class,
            // \Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful::class,
        ]);
        $middleware->alias([
            'lang' => App\Http\Middleware\SetLanguageMiddleware::class,
            'localeFromUrl' => App\Http\Middleware\SetLocaleFromUrl::class,
            'setWebConfig' => App\Http\Middleware\SetWebConfigMiddleware::class,
            'role' => \App\Http\Middleware\CheckUserRole::class,
            'userType' => \App\Http\Middleware\CheckUseType::class,
            'optional.sanctum' => \App\Http\Middleware\OptionalSanctumAuth::class,
            'auth' => \Illuminate\Auth\Middleware\Authenticate::class,
        ]);
        $middleware->priority([
            \App\Http\Middleware\TranslateApiTokenHeader::class,
            \Illuminate\Auth\Middleware\Authenticate::class,
        ]);
        $middleware->append([
            Illuminate\Http\Middleware\HandleCors::class
        ]);
        $middleware->trustProxies(at: [
            '*', // Trust all proxies (safe for local dev)
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {})
    ->create();
return $app;
