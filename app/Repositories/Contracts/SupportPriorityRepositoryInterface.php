<?php

namespace App\Repositories\Contracts;

use App\Models\SupportPriority\SupportPriority;

interface SupportPriorityRepositoryInterface
{
    public function update(SupportPriority $priority, array $data): SupportPriority;
    public function show(SupportPriority $priority): SupportPriority;
}
