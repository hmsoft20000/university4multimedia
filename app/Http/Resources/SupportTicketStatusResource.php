<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;


class SupportTicketStatusResource extends BaseJsonResource
{

    public function resolveData($request)
    {

        return [
            'id' => $this->id,
            'name' => $this->name,
            'color' => $this->color,
            'tickets_count' => $this->whenCounted('tickets', fn() => $this->tickets_count),
            'sort_number' => $this->sort_number,
            'translations' => $this->whenLoaded('translations', fn() => $this->translations),
        ];
    }
}
