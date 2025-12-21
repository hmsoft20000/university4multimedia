<?php

namespace App\Repositories\Contracts;

use App\Models\SupportTicketStatus\SupportTicketStatus;

interface SupportTicketStatusRepositoryInterface
{
    public function update(SupportTicketStatus $status, array $data): SupportTicketStatus;
    public function show(SupportTicketStatus $status): SupportTicketStatus;
}
