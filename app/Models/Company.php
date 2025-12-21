<?php

namespace App\Models;

use App\Models\GeneralModel;
use App\Models\Ticket\SupportTicket;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Vinkla\Hashids\Facades\Hashids;

class Company extends GeneralModel
{
    protected $table = 'support_companies';
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'id' => 'integer',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

    // relations,,,
    public function tickets(): HasMany
    {
        return $this->hasMany(SupportTicket::class, 'company_id');
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class, 'company_id');
    }

    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    // AutoFilterable Interface Implementation,,,

    public function defineRelationships(): array
    {
        return [
            'tickets' => 'tickets',
            'users' => 'users',
            'admin' => 'admin',
            'createdBy' => 'createdBy',
            'updatedBy' => 'updatedBy',
        ];
    }

    public function defineFieldSelectionMap(): array
    {
        $defaultMap = parent::defineFieldSelectionMap();

        $customMap = [
            // 'Public API Name' => 'relationship_name.column_name' OR 'base_column'
            'name' => 'name',
            'code' => 'code',
            'notes' => 'notes',
        ];

        return array_merge($defaultMap, $customMap);
    }

    public function defineFilterableAttributes(): array
    {

        $baseColumns = parent::defineFilterableAttributes();

        $relatedAttributes = [
            'users.name',
            'users.email',
            'users.mobile',
        ];

        return array_merge($baseColumns, $relatedAttributes);
    }

    public function defineSortableAttributes(): array
    {
        $baseColumns = parent::defineSortableAttributes();
        return array_merge($baseColumns);
    }
    public function defineGlobalSearchBaseAttributes(): array
    {
        return [];
    }

    public function defineGlobalSearchRelatedAttributes(): array
    {
        return [
            'admin.name',
            'admin.email',
            'admin.mobile',
            'notes',
        ];
    }

    protected static function booted()
    {
        static::created(function ($model) {

            $prefix = 'COMP-';
            $hash = Hashids::connection('main')->encode($model->id);
            $code = strtoupper($hash);
            $model->code = $prefix . $code;
            $model->saveQuietly();
        });
    }
}
