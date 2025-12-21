<?php

namespace App\Repositories\Eloquent;

use App\Models\SupportPriority\SupportPriority;
use App\Repositories\Contracts\SupportPriorityRepositoryInterface;

class SupportPriorityRepository implements SupportPriorityRepositoryInterface
{
    public function __construct(private readonly SupportPriority $model) {}

    public function update(SupportPriority $priority, array $data): SupportPriority
    {
        $priority->update($data);
        return $this->show($priority);
    }

    public function show(SupportPriority $priority): SupportPriority
    {
        return $priority;
    }
}
