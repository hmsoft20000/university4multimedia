<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Cross-Origin Resource Sharing (CORS) Configuration
    |--------------------------------------------------------------------------
    |
    | Here you may configure your settings for cross-origin resource sharing
    | or "CORS". This determines what cross-origin operations may execute
    | in web browsers. You are free to adjust these settings as needed.
    |
    | To learn more: https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS
    |
    */

    'paths' => ['api/*',  'sanctum/csrf-cookie'],

    // 'allowed_methods' => ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    'allowed_methods' => ['*'],

    'allowed_origins' => array_merge([], array_map('trim', explode(',', env('FRONTEND_URL', 'http://localhost')))),
    //      'allowed_origins' => [
    //     'https://test.sanarecare.com',
    //     'http://localhost',
    //   ],

    // 'allowed_origins' => [],

    // استخدم الأنماط هنا. النمط 'http://*' يسمح بأي رابط يبدأ بـ http
    // أو يمكنك وضع '*' فقط ليقبل كل شيء (وهو ما تريده) ويعيد الـ Origin كما هو للمتصفح
    'allowed_origins_patterns' => ['#.*#'],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 3600,

    'supports_credentials' => true,

];
