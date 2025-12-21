<?php

return [
    'validation' => [
        'update' => [
            'messages' => [
                'first_name.required' => 'الاسم الأول مطلوب.',
                'first_name.string' => 'يجب أن يكون الاسم الأول نصًا.',
                'first_name.max' => 'يجب ألا يتجاوز الاسم الأول 255 حرفًا.',
                'last_name.required' => 'الاسم الأخير مطلوب.',
                'last_name.string' => 'يجب أن يكون الاسم الأخير نصًا.',
                'last_name.max' => 'يجب ألا يتجاوز الاسم الأخير 255 حرفًا.',
                'mobile.required' => 'رقم الهاتف مطلوب.',
                'mobile.unique' => 'رقم الهاتف مستخدم بالفعل.',
                'mobile.phone' => 'رقم الهاتف غير صالح.',
                'image.image' => 'يجب أن تكون الصورة ملف صورة.',
                'password.confirmed' => 'تأكيد كلمة المرور غير متطابق.',
                'is_active.boolean' => 'يجب أن تكون الحالة نشطة أو غير نشطة.',
                'delete_image.boolean' => 'يجب أن تكون قيمة حذف الصورة صحيحة أو خاطئة.',
            ],
            'attributes' => [
                'first_name' => 'الاسم الأول',
                'last_name' => 'الاسم الأخير',
                'mobile' => 'رقم الهاتف',
                'image' => 'الصورة',
                'password' => 'كلمة المرور',
                'password_confirmation' => 'تأكيد كلمة المرور',
                'is_active' => 'الحالة النشطة',
                'delete_image' => 'حذف الصورة',
            ],
        ],
        'delete' => [
            'messages' => [
                'id.required' => 'معرف المستخدم مطلوب.',
                'id.exists' => 'المستخدم غير موجود.',
            ],
            'attributes' => [
                'id' => 'معرف المستخدم',
            ],
        ],
    ],
];
