<?php

namespace App\Models\SupportPriority;

use App\Models\GeneralModel;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupportPriority extends GeneralModel
{

    protected $keyType = 'string';
    public $incrementing = false;
    protected $primaryKey = 'key';

    protected $table = "support_priorities";
    protected $guarded = ['key'];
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
        return $this->hasMany(SupportPriorityTranslation::class, 'support_priority_id');
    }
}
