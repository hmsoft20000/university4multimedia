<?php

namespace App\Enums;

use ArchTech\Enums\Values;

enum UserTypeEnum: string
{
    use Values;
    case admin = "admin";
    case adminClient = "admin_client";
    case client = "client";
    case agent = "agent";
}
