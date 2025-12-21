<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class CheckUseType
{
    /**
     * Handle an incoming request.
     *
     * @param  \Illuminate\Http\Request  $request
     * @param  \Closure  $next
     * @return mixed
     */
    public function handle(Request $request, Closure $next, ...$types)
    {

        $user = Auth::user();

        info($user->type);

        foreach ($types as $type) {
            if ($user?->type === $type) {
                return $next($request);
            }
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
