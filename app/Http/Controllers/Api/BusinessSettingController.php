<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BusinessSetting\BusinessSettingRequest;
use App\Repositories\Contracts\BusinessSettingRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Config;

class BusinessSettingController extends Controller
{


    public function __construct(private BusinessSettingRepositoryInterface $repo) {}

    public function index(Request $request)
    {
        return  successResponse(
            data: $this->repo->all(),
        );
    }

    public function schema(Request $request)
    {
        $schemaData = Config::get('settings_schema');
        if (!$schemaData) {
            // You can return an error or a default schema
            return errorResponse(message: 'Settings schema not found.');
        }
        return  successResponse(
            data: $schemaData,
        );
    }

    public function update(BusinessSettingRequest $request)
    {
        // Gate::authorize('update', [BusinessSetting::class]);
        $validated = $request->validated();

        $re = $this->repo->updateAll($validated);

        return  successResponse(
            message: translate('messages.updated_successfully'),
            data: $this->repo->all(),
            with: ['re' => $re]
        );
    }
}
