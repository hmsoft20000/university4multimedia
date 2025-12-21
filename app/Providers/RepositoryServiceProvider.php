<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class RepositoryServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            \App\Repositories\Contracts\BusinessSettingRepositoryInterface::class,
            \App\Repositories\Eloquent\BusinessSettingRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\UserRepositoryInterface::class,
            \App\Repositories\Eloquent\UserRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\AuthRepositoryInterface::class,
            \App\Repositories\Eloquent\AuthRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\NotificationsRepositoryInterface::class,
            \App\Repositories\Eloquent\NotificationsRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\SupportPriorityRepositoryInterface::class,
            \App\Repositories\Eloquent\SupportPriorityRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\SupportTicketRepositoryInterface::class,
            \App\Repositories\Eloquent\SupportTicketRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\CompanyRepositoryInterface::class,
            \App\Repositories\Eloquent\CompanyRepository::class
        );
        $this->app->bind(
            \App\Repositories\Contracts\SupportTicketStatusRepositoryInterface::class,
            \App\Repositories\Eloquent\SupportTicketStatusRepository::class
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
