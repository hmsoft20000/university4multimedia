<?php

namespace App\Http\Middleware;

use App\Repositories\Contracts\BusinessSettingRepositoryInterface;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class SetWebConfigMiddleware
{
    public function __construct(
        private BusinessSettingRepositoryInterface $bookingRepo,
    ) {}
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $web_config = [];
        try {
            if (Schema::hasTable('business_settings')) {

                $web_config = Cache::rememberForever('business_settings', function () {
                    return $this->bookingRepo->all();
                });
            }

            Config::set('app.name', $web_config['company_name']);
            Config::set('app.web_config', $web_config);
        } catch (\Exception $exception) {
            throw $exception;
        }
        return $next($request);
    }
}
