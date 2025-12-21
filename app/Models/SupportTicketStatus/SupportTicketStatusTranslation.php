<?php

namespace App\Models\SupportTicketStatus;

use App\Models\GeneralModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportTicketStatusTranslation extends GeneralModel
{
    protected $table = "support_ticket_status_translations";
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

    public function status(): BelongsTo
    {
        return $this->belongsTo(SupportTicketStatus::class, 'support_ticket_status_id');
    }
}
