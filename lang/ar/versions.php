<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Validation Language Lines
    |--------------------------------------------------------------------------
    |
    | The following language lines contain the default error messages used by
    | the validator class. Some of these rules have multiple versions such
    | as the size rules. Feel free to tweak each of these messages here.
    |
    */

    'validation' => [
        'store' => [
            'messages' => [
                'name.required' => 'حقل الاسم مطلوب.',
                'name.unique' => 'الاسم موجود بالفعل.',
                'image.file' => 'يجب أن يكون الملف صورة صحيحة.',
            ],
            'attributes' => [
                'name' => 'الاسم',
                'image' => 'الصورة',
            ],
        ],
        'update' => [
            'messages' => [
                'id.exists' => 'الإصدار المحدد غير موجود.',
                'name.string' => 'يجب أن يكون الاسم نصاً.',
                'name.unique' => 'الاسم موجود بالفعل.',
                'image.file' => 'يجب أن يكون الملف صورة صحيحة.',
                'is_active.boolean' => 'يجب أن يكون الحقل نشط منطقياً.',
                'delete_image.boolean' => 'يجب أن يكون حذف الصورة منطقياً.',
            ],
            'attributes' => [
                'id' => 'المعرف',
                'name' => 'الاسم',
                'image' => 'الصورة',
                'is_active' => 'نشط',
                'delete_image' => 'حذف الصورة',
            ],
        ],
        'delete' => [
            'messages' => [
                'id.exists' => 'الإصدار المحدد غير موجود.',
            ],
            'attributes' => [
                'id' => 'المعرف',
            ],
        ],
    ],

];
