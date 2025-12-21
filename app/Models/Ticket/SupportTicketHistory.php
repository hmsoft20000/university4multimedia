<?php

namespace App\Models\Ticket;

use App\Models\GeneralModel;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportTicketHistory extends GeneralModel
{
    protected $table = 'support_ticket_history';
    protected $guarded = ['id'];

    // This model does not have its own updated_at timestamp
    const UPDATED_AT = null;

    protected function casts(): array
    {
        return [
            'id' => 'integer',
        ];
    }

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(SupportTicket::class, 'ticket_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
