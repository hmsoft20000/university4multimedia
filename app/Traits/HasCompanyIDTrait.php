<?php

namespace App\Traits;

use App\Enums\UserTypeEnum;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;

trait HasCompanyIDTrait
{

    public static function bootHasCompanyIDTrait()
    {
        static::addGlobalScope('company_id', function (Builder $builder) {
            if (auth()->check()) {
                $user = auth()->user();
                $userType = $user?->type ?? "";
                $isSuperAdmin =  in_array($userType, [
                    UserTypeEnum::admin->value,
                    UserTypeEnum::agent->value
                ]);
                if (!$isSuperAdmin) {
                    $companyId = $user->company_id;
                    $model = $builder->getModel();
                    if (hasColumn($model, 'company_id') && !is_null(auth()->user())) {
                        $tableName = $model->getTable();
                        $builder->whereRaw("`$tableName`.`company_id`='$companyId'");
                    }
                }
            }
        });
        static::creating(function (Model $model) {
            if (hasColumn($model, 'company_id') && !isset($model->company_id)) {
                $model->company_id = auth()->user()->company_id;
            }
        });
    }
}
