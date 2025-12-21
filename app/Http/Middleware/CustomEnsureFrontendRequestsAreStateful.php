<?php

namespace App\Http\Middleware;

use Symfony\Component\HttpFoundation\Response;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful as SanctumMiddleware;

class CustomEnsureFrontendRequestsAreStateful extends SanctumMiddleware
{
    public function handle($request, $next): Response
    {
        // قراءة القائمة من ملف الإعدادات
        // نستخدم array_filter لإزالة أي قيم فارغة قد تنتج عن explode
        $statelessClients = array_filter(config('sanctum.stateless_clients', []));

        $clientIdentifier = $request->header('X-Client-Application');
        
        // return $next($request);
        // التحقق مما إذا كان العميل موجوداً في القائمة
        if ($clientIdentifier && in_array($clientIdentifier, $statelessClients)) {
            return $next($request);
        }

        return parent::handle($request, $next);
    }
}
