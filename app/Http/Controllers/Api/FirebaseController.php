<?php


namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FcmToken;
use App\Models\User;
use App\Traits\NotificationTrait;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class FirebaseController extends Controller
{
    use NotificationTrait;

    public function syncSubscription(Request $request)
    {
        $request->validate([
            'topic_name' => 'required|string',
            'fcm_token' => 'required|string',
        ]);

        $user = $request->user();
        $fcmToken = $request->fcm_token;
        $newTopic = $request->topic_name;

        // --- PART 1: Standard Subscription Logic (Unchanged) ---
        $tokenRecord = FcmToken::where('token', $fcmToken)->first();
        $oldTopic = $tokenRecord ? $tokenRecord->topic_name : null;

        if ($oldTopic && $oldTopic !== $newTopic) {
            try {
                $this->unsubscribeFromTopicHandler($oldTopic, $fcmToken);
            } catch (\Exception $e) {
                Log::warning("Could not unsubscribe token from old topic during sync: " . $e->getMessage());
            }
        }

        try {
            $this->subscribeToTopicHandler($newTopic, $fcmToken);
        } catch (\Exception $e) {
            return errorResponse(
                message: 'Failed to subscribe to the new topic.'
            );
        }

        FcmToken::updateOrCreate(
            ['token' => $fcmToken],
            ['user_id' => $user?->id ?? null, 'topic_name' => $newTopic]
        );

        // --- PART 2: The On-Login Cleanup Logic ---
        $this->cleanupStaleTokensForUser($user, $fcmToken);

        return successResponse(
            message: 'Subscription synced and old tokens cleaned.'
        );
    }

    /**
     * Cleans up stale tokens for a given user, excluding the currently active token.
     *
     * @param \App\Models\User|null $user The user to clean up tokens for.
     * @param string $currentToken The token that was just synced, which should be excluded from cleanup.
     */
    private function cleanupStaleTokensForUser(?User $user, string $currentToken): void
    {
        // Get all OTHER tokens for this user.
        $otherTokens = FcmToken::where('user_id', $user?->id ?? null)
            ->where('token', '!=', $currentToken)
            ->pluck('token')
            ->toArray();

        if (empty($otherTokens)) {
            return; // Nothing to clean up.
        }

        try {
            $messaging = app('firebase.messaging');
            $validationResult = $messaging->validateRegistrationTokens($otherTokens);

            // Tokens that Firebase confirms are unregistered or invalid.
            $tokensToDelete = array_merge(
                $validationResult['invalid'],
                $validationResult['unknown']
            );

            if (!empty($tokensToDelete)) {
                Log::info('Login cleanup: Found ' . count($tokensToDelete) . ' stale tokens for user ' . $user?->id ?? null);
                FcmToken::whereIn('token', $tokensToDelete)->delete();
            }
        } catch (\Throwable $e) {
            // Log the error but don't fail the main login request.
            Log::error('Error during on-login FCM token cleanup for user ' . $user?->id ?? null . ': ' . $e->getMessage());
        }
    }


    /**
     * Allows an authenticated user to unsubscribe a specific device (token)
     * from notifications, effectively opting out on that device.
     */
    public function unsubscribeDevice(Request $request)
    {
        $request->validate([
            'fcm_token' => 'required|string',
        ]);

        $fcmToken = $request->fcm_token;
        $user = $request->user() ?? null;

        // 1. Find the token record in the database.
        // We double-check that the token belongs to the authenticated user for security.
        $tokenRecord = FcmToken::where('token', $fcmToken)
            ->where('user_id', $user?->id ?? null)
            ->first();

        // If the record doesn't exist or doesn't belong to this user, there's nothing to do.
        if (!$tokenRecord) {
            return successResponse(
                message: 'Device is not subscribed or already unsubscribed.'
            );
        }

        // 2. Unsubscribe the token from its topic using our efficient trait.
        try {
            $this->unsubscribeFromTopicHandler($tokenRecord->topic_name, $tokenRecord->token);
        } catch (\Exception $e) {
            // Log the error, but we will still delete the token from our DB.
            // The token might have been invalid anyway.
            Log::warning("Error unsubscribing token from Firebase during opt-out, but proceeding with DB deletion. Error: " . $e->getMessage());
        }

        // 3. Delete the token from our database.
        // This is the most important step. It prevents us from ever trying to send
        // a notification to this device again unless the user re-subscribes.
        $tokenRecord->delete();

        return successResponse(
            message: 'Successfully unsubscribed device from all notifications.'
        );
    }
}
