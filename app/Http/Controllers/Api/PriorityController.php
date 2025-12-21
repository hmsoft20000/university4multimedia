<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\Priority\{EditRequest};
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Resources\PriorityResource;
use App\Models\SupportPriority\SupportPriority;
use App\Repositories\Contracts\SupportPriorityRepositoryInterface;
use HMsoft\Cms\Enums\PaginationFormateEnum;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;

class PriorityController extends Controller
{
    public function __construct(protected SupportPriorityRepositoryInterface $repo) {}

    public function index(Request $request): JsonResponse
    {
        try {
            $prioritiesResult =  AutoFilterAndSortService::dynamicSearchFromRequest(
                SupportPriority::class,
                paginationFormate: PaginationFormateEnum::separated,
            );

            $priorities = collect($prioritiesResult['data'])->map(function ($priority) use ($request) {
                return (new PriorityResource($priority))->withFields($request->get('fields', null));
            });

            return successResponse(
                message: __('priority.retrieved'),
                data: $priorities,
                pagination: $prioritiesResult['pagination'],
            );
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('priority.retrieval_failed'), 500);
        }
    }

    public function show(Request $request, SupportPriority $priority): JsonResponse
    {
        try {
            $priority = $this->repo->show($priority);
            $priority = (new PriorityResource($priority))->withFields($request->get('fields', null));
            return successResponse(__('priority.retrieved'),  $priority);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('priority.retrieval_failed'), 500);
        }
    }

    public function update(EditRequest $request, SupportPriority $priority): JsonResponse
    {
        try {
            $priority = $this->repo->update($priority, $request->validated());
            $priority = (new PriorityResource($priority))->withFields($request->get('fields', null));
            return successResponse(__('priority.updated'),  $priority);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('priority.update_failed'), 500);
        }
    }
}
