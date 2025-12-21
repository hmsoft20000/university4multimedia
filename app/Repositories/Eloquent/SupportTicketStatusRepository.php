<?php

namespace App\Repositories\Eloquent;

use App\Models\SupportTicketStatus\SupportTicketStatus;
use App\Repositories\Contracts\SupportTicketStatusRepositoryInterface;

class SupportTicketStatusRepository implements SupportTicketStatusRepositoryInterface
{
    public function __construct(private readonly SupportTicketStatus $model) {}

    public function update(SupportTicketStatus $status, array $data): SupportTicketStatus
    {
        $status->update($data);
        return $this->show($status);
    }

    public function show(SupportTicketStatus $status): SupportTicketStatus
    {
        return $status;
    }
}
