<?php

namespace App\Models\SupportPriority;

use App\Models\GeneralModel;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SupportPriorityTranslation extends GeneralModel
{
    protected $table = "support_priority_translations";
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

    public function priority(): BelongsTo
    {
        return $this->belongsTo(SupportPriority::class, 'support_priority_id');
    }
}
