<?php

return [

    'validation' => [

        'delete' => [

            'messages' => [
                'id.exists' => 'The selected notification does not exist.',
            ],

            'attributes' => [
                'id' => 'Notification ID',
            ],

        ],

    ],

];
