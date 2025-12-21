<?php

namespace App\Enums;

use ArchTech\Enums\Values;

enum SupportTicketStatusEnum: string
{
    use Values;
    case new = "new";
    case inProgress = "in_progress";
    case resolved = "resolved";
    case closed = "closed";
}
