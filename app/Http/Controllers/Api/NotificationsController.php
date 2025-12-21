<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notification\{Delete};
use App\Http\Resources\NotificationResource;
use App\Models\Notifications;
use App\Repositories\Contracts\NotificationsRepositoryInterface;
use HMsoft\Cms\Services\Filters\AutoFilterAndSortService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationsController extends Controller
{
    public function __construct(
        private readonly NotificationsRepositoryInterface $repo,
    ) {}

    public function index(Request $request)
    {

        $result =  AutoFilterAndSortService::dynamicSearchFromRequest(
            model: Notifications::class,
            extraOperation: function (\Illuminate\Database\Eloquent\Builder &$query, $option) {
                $query->where('user_id', Auth::id());
            },
        );

        $result['data'] =  collect($result['data'])->map(function ($item) {
            return (new NotificationResource($item))->withFields(request()->get('fields'));
        })->all();

        return  successResponse(
            data: $result['data'],
            pagination: $result['pagination'],
        );
    }

    public function show(string $notification)
    {
        $notification = Notifications::where('key', $notification)->first();
        if (!$notification) abort(404);
        return  successResponse(
            data: (new NotificationResource($notification))->withFields(request()->get('fields'))
        );
    }

    public function readAll(Request $request)
    {
        Notifications::where('user_id', Auth::id())->update(['read_at' => now()]);
        return  successResponse(
            message: translate('messages.updated_successfully'),
        );
    }

    public function destroy(Delete $request, Notifications $notification)
    {
        $this->repo->destroy($notification);
        return  successResponse(
            message: translate('messages.deleted_successfully'),
        );
    }
}
