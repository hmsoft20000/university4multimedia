<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;
use Illuminate\Http\Request;

class SupportTicketHistoryResource extends BaseJsonResource
{
    public function resolveData(Request $request)
    {
        return [
            'id' => $this->id,
            'column_name' => $this->column_name,
            'old_value' => $this->old_value,
            'new_value' => $this->new_value,
            'user' => $this->whenLoaded('user', fn() => $this->user?->name),
            'created_at' => $this->created_at,
        ];
    }
}
