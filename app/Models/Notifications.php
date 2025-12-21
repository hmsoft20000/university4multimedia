<?php

namespace App\Models;

use App\Models\GeneralModel;

class Notifications extends GeneralModel
{

    /**
     * Table Name In Database.
     */
    protected $table = "notifications";

    /**
     * The attributes that aren't mass assignable.
     *
     * @var array<string>|bool
     */
    protected $guarded = ['id'];

    /**
     * Indicates if the IDs are auto-incrementing.
     *
     * @var bool
     */
    public $incrementing = false;

    protected static function boot()
    {
        parent::boot();
    }
}
