<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\{
    Auth\AuthController,
    BusinessSettingController,
    CompanyController,
    UserController,
    FirebaseController,
    PriorityController,
    SupportTicketController,
    SupportTicketStatusController,
    TelegramController,
};
use App\Http\Controllers\Api\Auth\TwoFactorSettingsController;

Route::middleware(['setWebConfig', 'lang', 'optional.sanctum'])->name('api.')->group(function () {

    Route::middleware(['auth:sanctum'])->group(function () {

        Route::apiResource('company', CompanyController::class)->names('company')->parameters('company')->middleware(['userType:admin']);

        Route::apiResource('priority', PriorityController::class)->only(['update', 'index', 'show']);

        Route::apiResource('support-ticket-status', SupportTicketStatusController::class)->only(['update', 'index', 'show']);

        Route::prefix('support-tickets')->name('support-tickets.')->group(function () {
            Route::get('/', [SupportTicketController::class, 'index'])->name('index');
            Route::get('/{ticket}', [SupportTicketController::class, 'show'])->name('show');
            Route::delete('/{ticket}', [SupportTicketController::class, 'destroy'])->name('destroy');
            Route::post('/{ticket}/start-session', [SupportTicketController::class, 'startSession'])->name('start-session');
            Route::post('/{ticket}', [SupportTicketController::class, 'update'])->name('update');
            Route::post('/', [SupportTicketController::class, 'store'])->name('store');
            Route::post('/{ticket}/resolve', [SupportTicketController::class, 'resolve'])->name('resolve');
        });

        // user
        Route::apiResource('user', UserController::class)->except(['update', 'index'])->middleware(['userType:admin,admin_client']);
        Route::get('/user', [UserController::class, 'index']);
        Route::post('/user/{user}', [UserController::class, 'update'])->middleware(['userType:admin,admin_client']);


        Route::group(['prefix' => 'settings', 'as' => 'settings'], function () {
            Route::get("", [BusinessSettingController::class, "index"]);
            Route::post("", [BusinessSettingController::class, "update"]);
            Route::get('/telegram', [TelegramController::class, 'getTelegramSettings']);
            Route::post('/telegram', [TelegramController::class, 'updateTelegramSettings']);
        })->middleware(['userType:admin']);
    });

    // auth routes
    Route::group(['prefix' => 'auth', 'as' => 'auth'], function () {

        Route::group(['prefix' => 'firebase', 'as' => 'firebase'], function () {
            Route::post('/login', [AuthController::class, 'loginWithFirebase']);
        });

        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/register', [CompanyController::class, 'register']);

        // Verify 2FA Login
        Route::post('/login/2fa/verify', [AuthController::class, 'verifyTwoFactorLogin']);

        Route::post('/forgot-password', [AuthController::class, 'sendResetLinkEmail']);
        Route::post('/verify-otp', [AuthController::class, 'verifyOtp']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);

        Route::group(['prefix' => 'firebase', 'as' => 'firebase'], function () {
            Route::post('/syncSubscription', [FirebaseController::class, 'syncSubscription']);
            Route::post('/unsubscribeDevice', [FirebaseController::class, 'unsubscribeDevice']);
        });;

        Route::middleware(['auth:sanctum'])->group(function () {

            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/user', [AuthController::class, 'user']);
            Route::post('/profile', [AuthController::class, 'updateProfile']);
            Route::post('/update-image', [AuthController::class, 'updateAvatar']);

            Route::get('/telegram/link', [TelegramController::class, 'getLink']);
            Route::post('/telegram/unlink', [TelegramController::class, 'unlink']);




            Route::prefix('2fa')->group(function () {
                Route::post('enable-totp', [TwoFactorSettingsController::class, 'enableTotp']);
                Route::post('confirm-totp', [TwoFactorSettingsController::class, 'confirmTotp']);
                Route::post('enable-email', [TwoFactorSettingsController::class, 'enableEmail']);
                Route::post('confirm-email', [TwoFactorSettingsController::class, 'confirmEmail']);
                Route::post('disable', [TwoFactorSettingsController::class, 'disable']);
            });
        });
    });
});

Route::post('/webhooks/telegram', [TelegramController::class, 'handleWebhook'])->middleware(['setWebConfig']);