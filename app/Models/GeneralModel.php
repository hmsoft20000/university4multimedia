<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\CURDTrait;
use App\Traits\HasCompanyIDTrait;
use HMsoft\Cms\Interfaces\AutoFilterable;
use HMsoft\Cms\Traits\General\IsAutoFilterable;

class GeneralModel extends Model implements AutoFilterable
{
    use  CURDTrait;
    use IsAutoFilterable;
    use HasCompanyIDTrait;
}
