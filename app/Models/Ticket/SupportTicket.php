<?php

namespace App\Models\Ticket;

use App\Models\Company;
use App\Models\GeneralModel;
use App\Models\SupportPriority\SupportPriority;
use App\Models\SupportTicketStatus\SupportTicketStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Vinkla\Hashids\Facades\Hashids;
use Illuminate\Database\Eloquent\Builder;

class SupportTicket extends GeneralModel
{
    protected $table = 'support_tickets';
    protected $guarded = ['id'];


    protected function casts(): array
    {
        return [
            'id' => 'integer',
            'request_date' => 'datetime',
            'started_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'request_user_id');
    }

    public function history(): HasMany
    {
        return $this->hasMany(SupportTicketHistory::class, 'ticket_id');
    }

    public function priority(): BelongsTo
    {
        return $this->belongsTo(SupportPriority::class, 'priority_id');
    }

    public function parentTicket(): BelongsTo
    {
        return $this->belongsTo(SupportTicket::class, 'parent_ticket_id');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(SupportTicketStatus::class, 'status_id');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }


    public function defineRelationships(): array
    {
        return [
            'company' => 'company',
            'requester' => 'requester',
            'parentTicket' => 'parentTicket',
            'priority' => 'priority',
            'history' => 'history',
            'assignee' => 'assignee',
        ];
    }

    public function defineFieldSelectionMap(): array
    {
        $defaultMap = parent::defineFieldSelectionMap();
        return array_merge($defaultMap, [
            'status' => 'status',
            'status_id' => 'status.id',
            'status_name' => 'status.translations.name',
            'priority_sort_number' => 'priority.sort_number',
        ]);
    }

    public function defineFilterableAttributes(): array
    {
        $baseColumns = parent::defineFilterableAttributes();
        $relatedAttributes = [
            'status_id',
        ];
        return array_merge($baseColumns, $relatedAttributes);
    }

    public function defineSortableAttributes(): array
    {
        $baseColumns = parent::defineSortableAttributes();
        return array_merge($baseColumns, [
            'priority_sort_number',
        ]);
    }


    protected static function booted()
    {
        static::created(function ($model) {

            $prefix = 'TICK-';
            $hash = Hashids::connection('main')->encode($model->id);
            $code = strtoupper($hash);
            $model->code = $prefix . $code;
            $model->saveQuietly();
        });

        static::addGlobalScope('ticket', function (Builder $builder) {});
    }
}
