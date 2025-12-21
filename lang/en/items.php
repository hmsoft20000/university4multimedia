<?php

return [
    'used_in_order' => 'This item is used in an order and cannot be deleted.',
    'validation' => [
        'delete' => [
            'messages' => [
                'id.exists' => 'The specified item does not exist.',
            ],
            'attributes' => [
                'id' => 'item ID',
            ],
        ],
        'store' => [
            'messages' => [
                'image.file' => 'The image must be a file.',
                'name.required' => 'The name field is required.',
                'name.unique' => 'This name has already been used.',
                'barcode.unique' => 'This barcode has already been used.',
                'price.numeric' => 'The price must be a number.',
            ],
            'attributes' => [
                'image' => 'image',
                'name' => 'name',
                'barcode' => 'barcode',
                'price' => 'price',
                'description' => 'description',
            ],
        ],
        'bulk_delete' => [
            'messages' => [
                'ids.required' => 'At least one item must be selected.',
                'ids.array' => 'The data must be an array.',
                'ids.min' => 'At least one item must be selected.',
                'ids.*.exists' => 'Some of the selected items do not exist.',
            ],
            'attributes' => [
                'ids' => 'IDs',
                'ids.*' => 'Item ID',
            ],
        ],
        'update' => [
            'messages' => [
                'id.exists' => 'The specified item does not exist.',
                'image.file' => 'The image must be a file.',
                'delete_image.boolean' => 'The delete image field must be true or false.',
                'name.string' => 'The name must be a string.',
                'name.unique' => 'This name has already been used.',
                'barcode.unique' => 'This barcode has already been used.',
                'price.numeric' => 'The price must be a number.',
            ],
            'attributes' => [
                'id' => 'item ID',
                'image' => 'image',
                'delete_image' => 'delete image',
                'name' => 'name',
                'barcode' => 'barcode',
                'price' => 'price',
                'description' => 'description',
            ],
        ],
    ]
];
