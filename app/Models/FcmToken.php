<?php

namespace App\Models;

use App\Models\GeneralModel;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FcmToken extends GeneralModel
{

    /**
     * Table Name In Database.
     */
    protected $table = "fcm_tokens";

    /**
     * The attributes that aren't mass assignable.
     *
     * @var array<string>|bool
     */
    protected $guarded = ['id'];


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
}
