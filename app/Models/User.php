<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;

use App\Models\Property\Property;
use App\Traits\HasCompanyIDTrait;
use HMsoft\Cms\Interfaces\AutoFilterable;
use HMsoft\Cms\Traits\General\IsAutoFilterable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

/**
 * Class User
 *
 * @property int $id Primary
 * @property mixed $first_name
 * @property mixed $last_name
 * @property mixed $type
 * @property mixed $is_admin
 * @property mixed $image
 * @property mixed $mobile
 * @property mixed $email
 * @property \Carbon\Carbon $email_verified_at
 * @property mixed $password
 * @property mixed $remember_token
 * @property mixed $is_blacklisted
 * @property string $blacklist_reason
 * @property string $is_active_reason
 * @property \Carbon\Carbon $subscription_start
 * @property \Carbon\Carbon $subscription_end
 * @property \Carbon\Carbon $created_at
 * @property \Carbon\Carbon $updated_at
 *
 * @package App\Models
 */
class User extends Authenticatable implements AutoFilterable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasApiTokens;
    use IsAutoFilterable;
    use HasCompanyIDTrait;


    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $table = 'users';
    protected $guarded = [
        'id',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'two_fa_secret',
        'two_fa_email_code',
    ];

    protected $appends = [
        // 'image_url',
        'name',
    ];


    public function getFilterableColumns(): array
    {
        $baseColumns = parent::getFilterableColumns();
        return array_merge($baseColumns, [
            'type',
            'is_admin',
            'is_active',
            'image',
            'mobile',
            'email',
        ]);
    }

    /**
     * {@inheritdoc}
     * Defines the whitelist of columns that can be used for sorting.
     */
    public function getSortableColumns(): array
    {
        return [
            'id',
            'first_name',
            'last_name',
            'type',
            'is_admin',
            'image',
            'mobile',
            'email',
            'email_verified_at',
            'password',
            'remember_token',
            'is_blacklisted',
            'blacklist_reason',
            'is_active_reason',
            'subscription_start',
            'subscription_end',
            'created_at',
            'updated_at',
        ];
    }

    /**
     * {@inheritdoc}
     * Defines the columns from the main table to be included in the global search.
     */
    public function getSearchableColumns(): array
    {
        return [
            'first_name',
            'last_name',
            'mobile',
            'email',
        ];
    }



    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
            'is_blacklisted' => 'boolean',
            'two_fa_enabled' => 'boolean',
            'two_fa_email_expires_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function name(): Attribute
    {
        return Attribute::make(
            get: fn($value, $attributes) => $attributes['first_name'] . ' ' . $attributes['last_name']
        );
    }

    public function isAdmin(): Attribute
    {
        return Attribute::make(
            get: fn($value, $attributes) => $this->type == 'admin'
        );
    }

    public function scopeNotInTypes($query, array $types)
    {
        return $query->where(function ($query) use ($types) {
            $query->whereNotIn('type', $types)->orWhere('type', null);
        });
    }

    public function scopeInTypes($query, array $types)
    {
        return $query->where(function ($query) use ($types) {
            $query->whereIn('type', $types)->orWhere('type', null);
        });
    }

    public function scopeNotInType($query, string $type)
    {
        return $query->where(function ($query) use ($type) {
            $query->where('type', '!=', $type)->orWhere('type', null);
        });
    }

    public function scopeInType($query, string $type)
    {
        return $query->where(function ($query) use ($type) {
            $query->where('type', $type)->orWhere('type', null);
        });
    }
}
