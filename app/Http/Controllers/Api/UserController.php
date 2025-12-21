<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\User\{Update, Delete, Store};
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class UserController extends Controller
{

    public function __construct(
        private readonly UserRepositoryInterface  $repo,
    ) {}

    public function index(Request $request)
    {

        $result =  AutoFilterAndSortService::dynamicSearchFromRequest(
            model: User::class,
            extraOperation: function (\Illuminate\Database\Eloquent\Builder &$query, $option) {
                $query->notInType('admin');
            },
        );

        $result['data'] =  collect($result['data'])->map(function ($item) {
            return (new UserResource($item))->withFields(request()->get('fields'));
        })->all();

        return  successResponse(
            data: $result['data'],
            pagination: $result['pagination'],
        );
    }

    public function show(User $user)
    {
        return  successResponse(
            data: (new UserResource($user))->withFields(request()->get('fields'))
        );
    }

    public function store(Store $request)
    {
        $validated = $request->validated();
        $user = $this->repo->store($validated);
        return  successResponse(
            message: translate('messages.added_successfully'),
            data: (new UserResource($user))->withFields(request()->get('fields'))
        );
    }

    public function update(Update $request, User $user)
    {
        $validated = $request->validated();
        $user = $this->repo->update($user, $validated);
        return  successResponse(
            message: translate('messages.updated_successfully'),
            data: (new UserResource($user))->withFields(request()->get('fields'))
        );
    }

    public function saveFcmToken(Request $request)
    {
        $user = Auth::user();
        $request->validate(['fcm_token' => 'required|string']);


        $user = $this->repo->update($user, [
            'fcm_token' => $request->input('fcm_token')
        ]);

        return  successResponse(
            message: translate('messages.updated_successfully'),
            data: (new UserResource($user))->withFields(request()->get('fields'))
        );
    }

    public function destroy(Delete $request, User $user)
    {
        $this->repo->destroy($user);
        return  successResponse(
            message: translate('messages.deleted_successfully'),
        );
    }
}
