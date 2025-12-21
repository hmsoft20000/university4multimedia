<?php

return [
    'validation' => [
        'store' => [
            'messages' => [
                'customer_name.required' => "The customer's name is required.",
                'customer_mobile.required' => "The customer's mobile number is required.",
                'items.required' => 'The order must contain at least one item.',
                'items.min' => 'The order must contain at least one item.',
                'items.*.type.required' => 'The type field for each item is required.',
                'items.*.type.in' => "The type for each item must be either 'item' or 'offer'.",
                'items.*.id.required' => 'The ID for each item is required.',
                'items.*.quantity.required' => 'The quantity for each item is required.',
                'items.*.quantity.min' => 'The quantity for each item must be at least 1.',
                'invalid_id_for_type' => 'The provided ID (:id) is not a valid :type.',
            ],
            'attributes' => [
                'customer_name' => 'Customer Name',
                'customer_mobile' => 'Customer Mobile',
                'customer_address' => 'Customer Address',
                'remarks' => 'Remarks',
                'items' => 'Items',
                'items.*.type' => 'Item Type',
                'items.*.id' => 'Item ID',
                'items.*.quantity' => 'Item Quantity',
            ],
            'types' => [
                'item' => 'Item',
                'offer' => 'Offer',
            ],
        ],
        'update_status' => [
            'messages' => [
                'status.required' => 'The status field is required.',
                'status.in' => 'The selected status is invalid.',
                'reject_reason.required_if' => 'The rejection reason is required when the status is "rejected".',
            ],
            'attributes' => [
                'status' => 'Status',
                'reject_reason' => 'Rejection Reason',
            ],
        ],
    ],
];
