<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;
use Illuminate\Http\Request;

class NotificationResource extends BaseJsonResource
{
    public function resolveData(Request $request)
    {

        return [
            'id' => $this->id,
            'title' => $this->title,
            'body' => $this->body,
            'resource_id' => $this->resource_id,
            'data' => json_decode($this->data),
            'type' => $this->type,
            'created_at' => $this->created_at,
            'read_at' => $this->read_at,
        ];

        return $data;
    }
}
