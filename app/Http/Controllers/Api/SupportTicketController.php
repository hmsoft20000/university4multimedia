<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\Ticket\{StoreRequest, UpdateRequest};
use App\Repositories\Contracts\SupportTicketRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Resources\SupportTicketResource;
use App\Models\Ticket\SupportTicket;
use App\Models\User;
use HMsoft\Cms\Enums\PaginationFormateEnum;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;
use Illuminate\Support\Facades\Auth;

class SupportTicketController extends Controller
{
    public function __construct(protected SupportTicketRepositoryInterface $repo) {}


    public function index(Request $request): JsonResponse
    {
        $supportTicketsResult =  AutoFilterAndSortService::dynamicSearchFromRequest(
            SupportTicket::class,
            paginationFormate: PaginationFormateEnum::separated,
            extraOperation: function ($query) {
                $query->with([
                    'company',
                    'requester',
                    'parentTicket',
                    'priority',
                    'history.user',
                    'status',
                    'assignee' => function ($query) {
                        $query->withoutGlobalScopes(['company_id']);
                    },
                    'priority',
                    'requester'
                ]);
            }
        );

        $supportTickets = collect($supportTicketsResult['data'])->map(function ($supportTicket) use ($request) {
            return (new SupportTicketResource($supportTicket))->withFields($request->get('fields', null));
        });

        return successResponse(
            message: __('support_ticket.retrieved'),
            data: $supportTickets,
            pagination: $supportTicketsResult['pagination'],
        );
    }

    public function show(Request $request, SupportTicket $ticket): JsonResponse
    {
        $ticket = $this->repo->show($ticket);
        $ticket = (new SupportTicketResource($ticket))->withFields($request->get('fields', null));
        return successResponse(
            message: __('support_ticket.retrieved'),
            data: $ticket
        );
    }


    public function update(UpdateRequest $request, SupportTicket $ticket): JsonResponse
    {
        try {
            $updatedTicket = $this->repo->update($ticket, $request->validated(), Auth::user());

            $resource = (new SupportTicketResource($updatedTicket))->withFields($request->get('fields', null));

            return successResponse(__('support_ticket.updated'), $resource);
        } catch (\Exception $e) {
            return errorResponse(__('support_ticket.update_failed'), 500);
        }
    }


    public function startSession(Request $request, SupportTicket $ticket): JsonResponse
    {
        $model = $this->repo->startSession($ticket, Auth::user());
        $model = (new SupportTicketResource($model))->withFields($request->get('fields', null));
        return successResponse(
            message: __('support_ticket.session_started'),
            data: $model
        );
    }

    public function resolve(Request $request, SupportTicket $ticket): JsonResponse
    {
        $validated = $request->validate(['resolution_notes' => 'required|string|min:10']);
        $model = $this->repo->addResolutionNotes($ticket, $validated, Auth::user());
        $model = (new SupportTicketResource($model))->withFields($request->get('fields', null));
        return successResponse(
            message: __('support_ticket.resolved'),
            data: $model
        );
    }

    public function store(StoreRequest $request): JsonResponse
    {
        try {
            $supportTicket = $this->repo->store($request->validated(), Auth::user());
            $supportTicket = (new SupportTicketResource($supportTicket))->withFields($request->get('fields', null));
            return successResponse(__('support_ticket.created'),  $supportTicket);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('support_ticket.creation_failed'), 500);
        }
    }

    public function destroy(Request $request, SupportTicket $supportTicket): JsonResponse
    {
        try {
            $this->repo->destroy($supportTicket);
            return successResponse(__('support_ticket.deleted'));
        } catch (\Exception $e) {
            return errorResponse(__('support_ticket.deletion_failed'), 500);
        }
    }
}
