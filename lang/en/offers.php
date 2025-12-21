<?php

return [
    'validation' => [
        'store' => [
            'messages' => [
                'type.required' => 'The offer type is required.',
                'type.in' => 'The selected offer type is invalid.',
                'item_id.required' => 'You must select an item for the offer.',
                'item_id.exists' => 'The selected item does not exist.',
                'quantity.required_if' => 'The quantity field is required when the offer type is "quantity".',
                'free_quantity.required_if' => 'The free quantity field is required when the offer type is "quantity".',
                'price.required_if' => 'The price field is required when the offer type is "price".',
                'percent.required_if' => 'The percentage field is required when the offer type is "percent".',
                'percent.max' => 'The percentage cannot be greater than 100.',
            ],
            'attributes' => [
                'type' => 'Offer Type',
                'item_id' => 'Item',
                'quantity' => 'Quantity',
                'free_quantity' => 'Free Quantity',
                'price' => 'Price',
                'percent' => 'Percentage',
            ],
        ],
        'update' => [
            // Usually, messages and attributes are the same for update
            // You can copy them from 'store' or reference them if needed.
            'messages' => [
                'type.required' => 'The offer type is required.',
                'type.in' => 'The selected offer type is invalid.',
                'item_id.required' => 'You must select an item for the offer.',
                'item_id.exists' => 'The selected item does not exist.',
                'quantity.required_if' => 'The quantity field is required when the offer type is "quantity".',
                'free_quantity.required_if' => 'The free quantity field is required when the offer type is "quantity".',
                'price.required_if' => 'The price field is required when the offer type is "price".',
                'percent.required_if' => 'The percentage field is required when the offer type is "percent".',
                'percent.max' => 'The percentage cannot be greater than 100.',
                'prohibited_field' => 'The :field field is not permitted for an offer of type ":type".',
            ],
            'attributes' => [
                'type' => 'Offer Type',
                'item_id' => 'Item',
                'quantity' => 'Quantity',
                'free_quantity' => 'Free Quantity',
                'price' => 'Price',
                'percent' => 'Percentage',
            ],
        ],
        'delete' => [
            'messages' => [
                'id.exists' => 'The selected offer does not exist.',
            ],
            'attributes' => [
                'id' => 'Offer ID',
            ],
        ],
    ],
];
