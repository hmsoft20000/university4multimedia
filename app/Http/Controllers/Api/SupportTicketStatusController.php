<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\Priority\{EditRequest};
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Resources\SupportTicketStatusResource;
use App\Models\SupportTicketStatus\SupportTicketStatus;
use App\Repositories\Contracts\SupportTicketStatusRepositoryInterface;
use HMsoft\Cms\Enums\PaginationFormateEnum;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;

class SupportTicketStatusController extends Controller
{
    public function __construct(protected SupportTicketStatusRepositoryInterface $repo) {}

    public function index(Request $request): JsonResponse
    {
        try {
            $statusesResult =  AutoFilterAndSortService::dynamicSearchFromRequest(
                SupportTicketStatus::class,
                paginationFormate: PaginationFormateEnum::separated,
                extraOperation: function ($query) {
                    $query->withCount('tickets');
                }
            );

            $statuses = collect($statusesResult['data'])->map(function ($status) use ($request) {
                return (new SupportTicketStatusResource($status))->withFields($request->get('fields', null));
            });

            return successResponse(
                message: __('support_ticket_status.retrieved'),
                data: $statuses,
                pagination: $statusesResult['pagination'],
            );
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('support_ticket_status.retrieval_failed'), 500);
        }
    }

    public function show(Request $request, SupportTicketStatus $status): JsonResponse
    {
        try {
            $status = $this->repo->show($status);
            $status = (new SupportTicketStatusResource($status))->withFields($request->get('fields', null));
            return successResponse(__('support_ticket_status.retrieved'),  $status);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('support_ticket_status.retrieval_failed'), 500);
        }
    }

    public function update(EditRequest $request, SupportTicketStatus $status): JsonResponse
    {
        try {
            $status = $this->repo->update($status, $request->validated());
            $status = (new SupportTicketStatusResource($status))->withFields($request->get('fields', null));
            return successResponse(__('support_ticket_status.updated'),  $status);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('support_ticket_status.update_failed'), 500);
        }
    }
}
