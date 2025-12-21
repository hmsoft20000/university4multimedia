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
                'name.required' => 'The name field is required.',
                'name.unique' => 'The name has already been taken.',
                'image.file' => 'The file must be a valid image.',
            ],
            'attributes' => [
                'name' => 'Name',
                'image' => 'Image',
            ],
        ],
        'update' => [
            'messages' => [
                'id.exists' => 'The specified version does not exist.',
                'name.string' => 'The name must be a string.',
                'name.unique' => 'The name has already been taken.',
                'image.file' => 'The file must be a valid image.',
                'is_active.boolean' => 'The active field must be boolean.',
                'delete_image.boolean' => 'The delete image field must be boolean.',
            ],
            'attributes' => [
                'id' => 'ID',
                'name' => 'Name',
                'image' => 'Image',
                'is_active' => 'Active',
                'delete_image' => 'Delete Image',
            ],
        ],
        'delete' => [
            'messages' => [
                'id.exists' => 'The specified version does not exist.',
            ],
            'attributes' => [
                'id' => 'ID',
            ],
        ],
    ],

];
