<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\Company\{StoreRequest, EditRequest};
use App\Repositories\Contracts\CompanyRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use HMsoft\Cms\Enums\PaginationFormateEnum;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;

class CompanyController extends Controller
{
    public function __construct(protected CompanyRepositoryInterface $repo) {}


    public function index(Request $request): JsonResponse
    {
        try {
            $companiesResult =  AutoFilterAndSortService::dynamicSearchFromRequest(
                Company::class,
                paginationFormate: PaginationFormateEnum::separated,
            );

            $companies = collect($companiesResult['data'])->map(function ($company) use ($request) {
                return (new CompanyResource($company))->withFields($request->get('fields', null));
            });

            return successResponse(
                message: __('company.retrieved'),
                data: $companies,
                pagination: $companiesResult['pagination'],
            );
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('company.retrieval_failed'), 500);
        }
    }

    public function show(Request $request, Company $company): JsonResponse
    {
        try {
            $company = $this->repo->show($company);
            $company = (new CompanyResource($company))->withFields($request->get('fields', null));
            return successResponse(__('company.retrieved'),  $company);
        } catch (\Exception $e) {
            return errorResponse(__('company.retrieval_failed'), 500);
        }
    }

    public function store(StoreRequest $request): JsonResponse
    {
        try {
            $company = $this->repo->store($request->validated());
            $company = (new CompanyResource($company))->withFields($request->get('fields', null));
            return successResponse(__('company.created'),  $company);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('company.creation_failed'), 500);
        }
    }

    public function register(StoreRequest $request): JsonResponse
    {
        try {
            $data = $request->validated();
            // free_trial_days_period from web config

            $free_trial_days_period = getWebConfig('free_trial_days_period');

            if ($free_trial_days_period) {
                $free_trial_days_period = (int) $free_trial_days_period;
                $data['expired_at'] = now()->addDays($free_trial_days_period);
                $data['free_trial_days_period'] = $free_trial_days_period;
            } else {
                $data['expired_at'] = null;
                $data['free_trial_days_period'] = null;
            }
            $data['admin']['is_active'] = true;
            $company = $this->repo->store($data);
            $company = (new CompanyResource($company))->withFields($request->get('fields', null));
            return successResponse(__('company.created'),  $company);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('company.creation_failed'), 500);
        }
    }

    public function update(EditRequest $request, Company $company): JsonResponse
    {
        try {
            $company = $this->repo->update($company, $request->validated());
            $company = (new CompanyResource($company))->withFields($request->get('fields', null));
            return successResponse(__('company.updated'),  $company);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('company.update_failed'), 500);
        }
    }

    public function destroy(Request $request, Company $company): JsonResponse
    {
        try {
            $this->repo->destroy($company);
            return successResponse(__('company.deleted'));
        } catch (\Exception $e) {
            return errorResponse(__('company.deletion_failed'), 500);
        }
    }
}
