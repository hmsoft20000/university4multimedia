<?php

namespace App\Traits;

use App\Data\NotificationData;
use App\Models\School;
use Illuminate\Support\Facades\Log;

trait NotificationTrait
{

    /**
     * Subscribe a device token to a topic using Laravel's service container.
     *
     * @param string $topicName The name of the topic.
     * @param string $fcmToken The FCM device token.
     * @return array The result from Firebase.
     */
    public function subscribeToTopicHandler(string $topicName, string $fcmToken): array
    {
        if (empty($fcmToken) || empty($topicName)) {
            throw new \InvalidArgumentException('Token or Topic Name cannot be empty.');
        }

        try {
            $messaging = app('firebase.messaging');
            return $messaging->subscribeToTopic($topicName, $fcmToken);
        } catch (\Throwable $th) {
            info('CRITICAL: Firebase subscribeToTopic failed.', [
                'topic' => $topicName,
                'token_snippet' => substr($fcmToken, 0, 15) . '...',
                'error_message' => $th->getMessage(),
                'error_trace' => $th->getTraceAsString(),
            ]);
            throw $th;
        }
    }


    public function unsubscribeFromTopicHandler(string $topicName, string $fcmToken): array
    {
        if (empty($fcmToken) || empty($topicName)) {
            throw new \InvalidArgumentException('Token or Topic Name cannot be empty.');
        }

        try {
            $messaging = app('firebase.messaging');
            return $messaging->unsubscribeFromTopic($topicName, $fcmToken);
        } catch (\Throwable $th) {
            Log::warning('Firebase unsubscribeFromTopic failed.', ['topic' => $topicName, 'error' => $th->getMessage()]);
            throw $th; // Re-throw to let the controller handle it
        }
    }


    /**
     * @param NotificationData $info notification info.
     */
    function send(
        NotificationData $info
    ) {
        try {

            $messaging = app('firebase.messaging');

            $message = \Kreait\Firebase\Messaging\CloudMessage::withTarget(
                type: $info->targetType,
                value: $info->targetValue
            );

            if (isset($info->data['title']) && isset($info->data['body'])) {
                $notification = \Kreait\Firebase\Messaging\Notification::create(
                    title: $info->data['title'],
                    body: $info->data['body'],
                );
                $message = $message->withNotification($notification);
            }

            if (!empty($info->data)) {
                $message = $message->withData($info->data);
            }

            return $messaging->send($message);
        } catch (\Throwable $th) {
            Log::error('Failed to send FCM message.', ['target' => $info->targetValue, 'error' => $th->getMessage()]);
            throw $th;
        }
    }
}
