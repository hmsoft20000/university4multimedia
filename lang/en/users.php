<?php

return [
    'validation' => [
        'update' => [
            'messages' => [
                'first_name.required' => 'First name is required.',
                'first_name.string' => 'First name must be a string.',
                'first_name.max' => 'First name must not exceed 255 characters.',
                'last_name.required' => 'Last name is required.',
                'last_name.string' => 'Last name must be a string.',
                'last_name.max' => 'Last name must not exceed 255 characters.',
                'mobile.required' => 'Mobile number is required.',
                'mobile.unique' => 'Mobile number is already taken.',
                'mobile.phone' => 'Mobile number is invalid.',
                'image.image' => 'The image must be an image file.',
                'password.confirmed' => 'Password confirmation does not match.',
                'is_active.boolean' => 'Active status must be true or false.',
                'delete_image.boolean' => 'Delete image value must be true or false.',
            ],
            'attributes' => [
                'first_name' => 'first name',
                'last_name' => 'last name',
                'mobile' => 'mobile number',
                'image' => 'image',
                'password' => 'password',
                'password_confirmation' => 'password confirmation',
                'is_active' => 'active status',
                'delete_image' => 'delete image',
            ],
        ],
        'delete' => [
            'messages' => [
                'id.required' => 'User ID is required.',
                'id.exists' => 'User does not exist.',
            ],
            'attributes' => [
                'id' => 'user ID',
            ],
        ],
    ],
];
