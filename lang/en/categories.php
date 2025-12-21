<?php

return [
    'validation' => [
        'delete' => [
            'messages' => [
                'id.exists' => 'The specified category does not exist.',
            ],
            'attributes' => [
                'id' => 'category ID',
            ],
        ],
        'store' => [
            'messages' => [
                'image.file' => 'The image must be a file.',
                'image.nullable' => 'The image field is optional.',
                'name.required' => 'The name field is required.',
                'name.unique' => 'This name has already been taken.',
                'name.string' => 'The name must be a string.',
            ],
            'attributes' => [
                'image' => 'image',
                'name' => 'name',
            ],
        ],
        'update' => [
            'messages' => [
                'id.exists' => 'The specified category does not exist.',
                'image.file' => 'The image must be a file.',
                'image.nullable' => 'The image field is optional.',
                'delete_image.boolean' => 'The delete image field must be true or false.',
                'name.string' => 'The name must be a string.',
                'name.unique' => 'This name has already been taken.',
            ],
            'attributes' => [
                'id' => 'category ID',
                'image' => 'image',
                'delete_image' => 'delete image',
                'name' => 'name',
            ],
        ],
    ],
    'messages' => [
        'cannot_delete_category_with_items' => 'Cannot delete category because it contains associated items.',
    ]
];
