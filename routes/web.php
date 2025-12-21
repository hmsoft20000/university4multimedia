<?php

use App\Models\BusinessSetting;
use Illuminate\Support\Facades\Route;

Route::get('/create-storage-link', function () {
    $target = storage_path('app/public');
    $link = public_path('storage');
    if (file_exists($link)) {
        return 'Symbolic link already exists.';
    }
    try {
        symlink($target, $link);
        return 'Symbolic link created successfully!';
    } catch (\Exception $e) {
        return 'Failed to create symbolic link: ' . $e->getMessage();
    }
});


Route::get('/insertTeleSettings', function () {
    BusinessSetting::createOrUpdate([
        'type' => 'telegram',
        'value' => json_encode([
            'boot' => [
                'token' => '6352611873:AAFRlw55N6vELT08RzqgQSJPVcVSWYaA44M',
                'username' => '@HMsoft_Bot',
                'webhook_url' => 'https://your-domain.com/api/webhooks/telegram'
            ]
        ])
    ]);
    return 'Settings inserted successfully';
});
