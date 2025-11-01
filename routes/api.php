<?php

use App\Http\Controllers\API\{AuthController};
use Illuminate\Support\Facades\Route;


Route::group(['prefix' => 'auth', 'as' => 'auth.', 'middleware' => ['optional_auth']], function () {
    Route::post('/login', [AuthController::class, 'login'])->name('login');
    Route::post('/forgot-password', [AuthController::class, 'sendResetLinkEmail'])->name('forgot-password');
    Route::post('/reset-password', [AuthController::class, 'resetPassword'])->name('reset-password');
    Route::post('/verify-otp', [AuthController::class, 'verifyOtp'])->name('verify-otp');

    Route::post('/logout', [AuthController::class, 'logout'])->name('logout');


    Route::group(['middleware' => ['auth:sanctum']], function () {
        Route::get('/user', [AuthController::class, 'user'])->name('user');
        Route::get('/profile', [AuthController::class, 'profile'])->name('profile');
        Route::put('/profile', [AuthController::class, 'updateProfile'])->name('profile.update');
        Route::post('/update-image', [AuthController::class, 'updateAvatar'])->name('profile.updateImage');
    });
});
