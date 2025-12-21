<?php

namespace App\Models\SupportTicketStatus;

use App\Models\GeneralModel;
use App\Models\Ticket\SupportTicket;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupportTicketStatus extends GeneralModel
{

    protected $keyType = 'string';
    public $incrementing = false;
    protected $primaryKey = 'id';

    protected $table = "support_ticket_statuses";
    protected $guarded = ['id'];
    public $timestamps = false;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    public function translations(): HasMany
    {
        return $this->hasMany(SupportTicketStatusTranslation::class, 'support_ticket_status_id');
    }

    public function tickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class, 'status_id','id');
    }
}
