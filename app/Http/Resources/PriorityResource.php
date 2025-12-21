<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;


class PriorityResource extends BaseJsonResource
{

    public function resolveData($request)
    {

        return [
            'key' => $this->key,
            'color' => $this->color,
            'name' => $this->name,
            'sort_number' => $this->sort_number,
        ];
    }
}
