<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;

class UserResource extends BaseJsonResource
{
    public function resolveData($request)
    {

        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type,
            'company_id' => $this->company_id,
            'is_active' => $this->is_active,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'mobile' => $this->mobile,
            'is_admin' => $this->isAdmin,
            'two_fa_type' => $this->two_fa_type,
            'two_fa_enabled' => $this->two_fa_enabled,
            'created_at' => $this->created_at->toDateTimeString(),
            'updated_at' => $this->updated_at->toDateTimeString(),
        ];
    }
}
