<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;


class UserResource extends JsonResource
{

    public function resolveData($request)
    {

        return [
            'id' => $this->id,
            'name' => $this->name,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'email' => $this->email,
            'mobile' => $this->mobile,
            'image_url' => $this->image_url,
            'image' => $this->image,
            'parent_id' => $this->parent_id,
            'parent' => $this->whenLoaded('parent', new UserResource($this->parent)),
            'is_admin' => $this->is_admin,
        ];
    }
}
