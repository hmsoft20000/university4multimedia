<?php

namespace App\Http\Resources;

use HMsoft\Cms\Http\Resources\BaseJsonResource;
use Illuminate\Http\Request;

class SupportTicketResource extends BaseJsonResource
{
    public function resolveData(Request $request)
    {

        return [
            'id' => $this->id,
            'code' => $this->code,
            'parent_ticket_id' => $this->parent_ticket_id,
            'company_id' => $this->company_id,
            'requester_id' => $this->requester_id,
            'request_user_id' => $this->request_user_id,
            'request_date' => $this->request_date,
            'remote_id' => $this->remote_id,
            'message' => $this->message,
            'priority_id' => $this->priority_id,
            'status' => $this->whenLoaded('status', fn() => new SupportTicketStatusResource($this->status)),
            'status_id' => $this->status_id,
            'is_archived' => $this->is_archived,
            'scheduled_at' => $this->scheduled_at,
            'started_at' => $this->started_at,
            'finished_at' => $this->finished_at,
            'resolution_notes' => $this->resolution_notes,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,

            'company' => $this->whenLoaded('company', fn() => new CompanyResource($this->company)),
            'requester' => $this->whenLoaded('requester', fn() => new UserResource($this->requester)),
            'assignee' => $this->whenLoaded('assignee', fn() => new UserResource($this->assignee)),
            'parent_ticket' => $this->whenLoaded('parentTicket', fn() => new SupportTicketResource($this->parentTicket)),
            'priority' => $this->whenLoaded('priority', fn() => new PriorityResource($this->priority)),
            'history' => $this->whenLoaded('history', fn() => SupportTicketHistoryResource::collection($this->history)),
        ];
    }
}
