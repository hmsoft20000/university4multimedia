<?php

namespace App\Repositories\Contracts;

use App\Models\Ticket\SupportTicket;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

interface SupportTicketRepositoryInterface
{
    // We define specific actions for the support workflow
    public function store(array $data, User $user): Model;
    public function show(SupportTicket $model): Model;
    public function destroy(SupportTicket $model): bool;
    public function update(SupportTicket $ticket, array $data, User $user): Model;
    public function startSession(SupportTicket $ticket, User $user): Model;
    public function addResolutionNotes(SupportTicket $ticket, array $data, User $user): Model;
}
