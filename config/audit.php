<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Enable / Disable audit globally
    |--------------------------------------------------------------------------
    */
    'enabled' => true,

    /*
    |--------------------------------------------------------------------------
    | Models you want to ignore completely
    |--------------------------------------------------------------------------
    | مثال: تعطيل التدقيق عن نموذج معين
    |
    | 'ignored_models' => [
    |     App\Models\AuditLog::class,
    | ],
    */
    'ignored_models' => [
        App\Models\Log::class
    ],

    /*
    |--------------------------------------------------------------------------
    | Columns to ignore per model
    |--------------------------------------------------------------------------
    | يمكنك منع تتبع أعمدة معينة داخل موديل محدد
    |
    | 'ignored_columns' => [
    |     App\Models\User::class => ['password', 'remember_token'],
    |     App\Models\Item::class => ['created_at', 'updated_at'],
    | ],
    */
    'ignored_columns' => [
        App\Models\User::class => ['password', 'remember_token'],
        App\Models\Item::class => ['created_at', 'updated_at'],
        App\Models\Currency::class => ['created_at', 'updated_at'],
        App\Models\ItemPricing::class => ['created_at', 'updated_at'],
    ],

    /*
    |--------------------------------------------------------------------------
    | Actions to ignore per model
    |--------------------------------------------------------------------------
    | تجاهل Actions معينة مثل UPDATE / DELETE / INSERT
    |
    | 'ignored_actions' => [
    |     App\Models\User::class => ['DELETE'],
    | ],
    */
    'ignored_actions' => [],

    /*
    |--------------------------------------------------------------------------
    | Action Messages
    |--------------------------------------------------------------------------
    | هذا الجزء الذي يحدد ال action_name
    | يعتمد على table_name + column_name + action
    */
    'messages' => [

        "UPDATE" => [
            "items" => [
                "name" => "تحديث اسم الصنف",
            ],
            'currencies' => [
                "name" => "تحديث اسم العملة",
                'code' => 'تحديث كود العملة',
            ],
            'item_pricing' => [
                'buy'  => 'تحديث سعر الشراء',
                'sale' => 'تحديث سعر البيع',
            ],
            "user" => [
                'is_active'  => 'تحديث حالة الحساب',
                'first_name' => 'تحديث الاسم الأول',
                'last_name'  => 'تحديث الاسم الأخير',
                'email'      => 'تحديث البريد الإلكتروني',
                'mobile'     => 'تحديث الهاتف',
                'address'    => 'تحديث العنوان',
            ]
        ],

        "INSERT" => [
            "items"        => "إضافة صنف جديد",
            "currencies"   => "إضافة عملة جديدة",
            "item_pricing" => "إضافة سعر لصنف",
            "user"         => "إضافة حساب جديد",
        ],

        "DELETE" => [
            "items"        => "حذف صنف",
            "currencies"   => "حذف عملة",
            "item_pricing" => "حذف سعر",
            "user"         => "حذف حساب",
        ],

        "LOGIN"        => "تسجيل الدخول",
        "LOGIN_FAILED" => "فشل تسجيل الدخول",
        "LOGOUT"       => "تسجيل الخروج",
    ],


    /*
    |--------------------------------------------------------------------------
    | Column Name Arabic Translations
    |--------------------------------------------------------------------------
    | تستخدم داخل وصف التعديل "description"
    | مثال: "تم تعديل السعر من 100 إلى 150"
    */
    'column_names' => [

        'currencies.name'        => 'الاسم',
        'currencies.code'        => 'الكود',
        'currencies.is_active'   => 'الحالة',


        'items.name'        => 'الاسم',
        'items.is_active'        => 'الحالة',
        'items.is_main'        => 'الحالة',

        'item_pricing.buy'        => 'سعر الشراء',
        'item_pricing.sale'        => 'سعر البيع',
        'item_pricing.buy_old'        => 'سعر الشراء القديم',
        'item_pricing.sale_old'        => 'سعر البيع القديم',
        'item_pricing.buy_pointer'        => 'سعر الشراء المؤشر',
        'item_pricing.sale_pointer'        => 'سعر البيع المؤشر',

        'users.first_name'        => 'الاسم الأول',
        'users.last_name'        => 'الاسم الأخير',
        'users.mobile'        => 'الهاتف',
        'users.email'        => 'البريد الإلكتروني',
        'users.address'        => 'العنوان',
        'users.is_active'        => 'الحالة',

    ],

];
