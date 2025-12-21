<?php

return [
    'used_in_order' => 'يوجد طلبيات على الصنف لا يمكن حذفه.',
    'validation' => [
        'delete' => [
            'messages' => [
                'id.exists' => 'العنصر المحدد غير موجود.',
            ],
            'attributes' => [
                'id' => 'معرف العنصر',
            ],
        ],
        'store' => [
            'messages' => [
                'image.file' => 'يجب أن تكون الصورة ملفاً.',
                'name.required' => 'حقل الاسم مطلوب.',
                'name.unique' => 'هذا الاسم مستخدم بالفعل.',
                'name.string' => 'يجب أن يكون الاسم نصاً.',
                'name.max' => 'يجب أن يكون الاسم أقصر من 255 حرف.',
                'name.min' => 'يجب أن يكون الاسم أطول من 3 حرف.',
                'pricing.required' => 'حقل السعر مطلوب.',
                'pricing.*.currency_id.required' => 'حقل العملة مطلوب.',
                'pricing.*.currency_id.exists' => 'العملة المحددة غير موجودة.',
                'pricing.*.sale.required' => 'حقل السعر البيعي مطلوب.',
                'pricing.*.sale.numeric' => 'يجب أن يكون السعر البيعي رقماً.',
                'pricing.*.sale.min' => 'يجب أن يكون السعر البيعي أكبر من صفر.',
                'pricing.*.buy.required' => 'حقل السعر الشراء مطلوب.',
                'pricing.*.buy.numeric' => 'يجب أن يكون السعر الشراء رقماً.',
                'pricing.*.buy.min' => 'يجب أن يكون السعر الشراء أكبر من صفر.',
            ],
            'attributes' => [
                'image' => 'الصورة',
                'name' => 'الاسم',
                'pricing' => 'السعر',
                'pricing.*.currency_id' => 'العملة',
                'pricing.*.sale' => 'السعر البيعي',
                'pricing.*.buy' => 'السعر الشراء',
                'is_active' => 'الحالة النشطة',
            ],
        ],
        'bulk_delete' => [
            'messages' => [
                'ids.required' => 'يجب اختيار عنصر واحد على الأقل.',
                'ids.array' => 'يجب أن تكون البيانات مصفوفة.',
                'ids.min' => 'يجب اختيار عنصر واحد على الأقل.',
                'ids.*.exists' => 'بعض العناصر المحددة غير موجودة.',
            ],
            'attributes' => [
                'ids' => 'المعرفات',
                'ids.*' => 'معرف العنصر',
            ],
        ],
        'update' => [
            'messages' => [
                'id.exists' => 'العنصر المحدد غير موجود.',
                'image.file' => 'يجب أن تكون الصورة ملفاً.',
                'delete_image.boolean' => 'يجب أن يكون حقل حذف الصورة صحيحاً أو خطأ.',
                'name.string' => 'يجب أن يكون الاسم نصاً.',
                'name.unique' => 'هذا الاسم مستخدم بالفعل.',
                'name.max' => 'يجب أن يكون الاسم أقصر من 255 حرف.',
                'name.min' => 'يجب أن يكون الاسم أطول من 3 حرف.',
                'pricing.required' => 'حقل السعر مطلوب.',
                'pricing.*.currency_id.required' => 'حقل العملة مطلوب.',
                'pricing.*.currency_id.exists' => 'العملة المحددة غير موجودة.',
                'pricing.*.sale.required' => 'حقل السعر البيعي مطلوب.',
                'pricing.*.sale.numeric' => 'يجب أن يكون السعر البيعي رقماً.',
                'pricing.*.sale.min' => 'يجب أن يكون السعر البيعي أكبر من صفر.',
                'pricing.*.buy.required' => 'حقل السعر الشراء مطلوب.',
                'pricing.*.buy.numeric' => 'يجب أن يكون السعر الشراء رقماً.',
                'pricing.*.buy.min' => 'يجب أن يكون السعر الشراء أكبر من صفر.',
            ],
            'attributes' => [
                'id' => 'معرف العنصر',
                'image' => 'الصورة',
                'delete_image' => 'حذف الصورة',
                'name' => 'الاسم',
                'pricing' => 'السعر',
                'pricing.*.currency_id' => 'العملة',
                'pricing.*.sale' => 'السعر البيعي',
                'pricing.*.buy' => 'السعر الشراء',
                'is_active' => 'الحالة النشطة',
            ],
        ],
    ]
];
