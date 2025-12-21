<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;

class CompanyResource extends BaseJsonResource
{

    public function resolveData($request)
    {

        return [
            'id' => $this->id,
            'name' => $this->name,
            'code' => $this->code,
            'expired_at' => $this->expired_at,
            'notes' => $this->notes,
            'created_by' => $this->whenLoaded('created_by', new UserResource($this->created_by)),
            'updated_by' => $this->whenLoaded('updated_by', new UserResource($this->updated_by)),
            'user' => $this->whenLoaded('users', function () {
                return UserResource::collection($this->users);
            }),
            'ticket' => $this->whenLoaded('tickets', function () {
                return SupportTicketResource::collection($this->tickets);
            }),
            'admin' => $this->whenLoaded('admin', new UserResource($this->admin)),
            'priority' => $this->whenLoaded('priority', new PriorityResource($this->priority)),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
