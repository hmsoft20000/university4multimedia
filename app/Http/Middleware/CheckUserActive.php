<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CheckUserActive
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next)
    {

        $user = Auth::user();

        if ($user?->is_active == true) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            return errorResponse(
                message: __('errors.403.message'),
                state: 403
            );
        }
        abort(403, 'Unauthorized action.');
    }
}
