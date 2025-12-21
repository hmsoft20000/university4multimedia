<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;

class LogResource extends BaseJsonResource
{
    public function resolveData($request)
    {
        return [
            'user'        => $this->user->name ?? 'System',
            'action_name'      => $this->action_name ?? $this->action,
            'details'     => $this->description,
            'ip_address'  => $this->ip_address,
            'severity'  => $this->severity,
            'created_at'  => $this->created_at->format('Y-m-d H:i:s'),
        ];
    }
}
