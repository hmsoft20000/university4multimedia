<?php

namespace App\Repositories\Eloquent;

use App\Exceptions\CredentialsDoNotMatchException;
use App\Models\User;
use App\Repositories\Contracts\AuthRepositoryInterface;
use App\Services\PasswordResetService;
use App\Traits\FileManagerTrait;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthRepository implements AuthRepositoryInterface
{
    protected PasswordResetService $passwordResetService;
    use FileManagerTrait;

    public function __construct()
    {
        $this->passwordResetService = new PasswordResetService();
    }

    public function register(array $data)
    {
        $data['password'] = Hash::make($data['password']);
        $user = User::create($data);

        return $user;
    }

    public function login(array $data)
    {
        $loginIdentifier = $data['login_identifier'];

        // Determine login field type
        if (filter_var($loginIdentifier, FILTER_VALIDATE_EMAIL)) {
            $field = 'email';
        } else {
            $field = 'mobile';
        }

        // Fetch the user
        $user = User::where($field, $loginIdentifier)->first();

        // Check credentials
        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw new CredentialsDoNotMatchException(__('cms::auth.credentials_do_not_match'));
        }

        // Create Sanctum token
        $token = $user->createToken('api-token')->plainTextToken;

        return [
            'user'  => $user,
            'token' => $token
        ];
    }


    public function logout(Request $request)
    {
        $request->user()->tokens()->delete();

        return true;
    }

    public function user(Request $request)
    {
        return $request->user();
    }

    public function sendResetLinkEmail(array $data)
    {
        $email = $data['login_identifier'];
        $ip = request()->ip();

        $this->passwordResetService->sendOtp($email, $ip);

        return true;
    }

    public function resetpassword(array $data)
    {
        $email = $data['login_identifier'];
        $otp = $data['otp'];
        $newpassword = $data['password'];

        $this->passwordResetService->validateOtp($email, $otp);
        $this->passwordResetService->resetpassword($email, $newpassword);

        return true;
    }

    public function updateProfile(array $data)
    {
        $user = User::find($data['id'] ?? null);

        if (!$user) {
            throw new \Exception(__('cms::auth.profile_update_failed'));
        }

        if (array_key_exists('password', $data)) {
            $data['password'] = Hash::make($data['password']);
        }
        $user->fill($data);
        $user->save();
        return $user;
    }

    public function verifyOtp(array $data)
    {
        $email = $data['login_identifier'];
        $otp = $data['otp'];

        $this->passwordResetService->validateOtp($email, $otp);

        return true;
    }


    /**
     * Uploads or updates a user's avatar.
     *
     * @param \Illuminate\Http\UploadedFile $file The new image file.
     * @param \App\Models\User $user The user model.
     * @return string The new filename.
     */
    public function updateUserAvatar($file, User $user): string
    {
        $folderPath = 'users';

        // Delete the old image if it exists
        if ($user->image) {
            $this->deleteFile(filePath: $folderPath . '/' . $user->image, disk: 'public');
        }

        // Upload the new image
        $newFileName = $this->upload(dir: $folderPath . '/', file: $file, disk: 'public');

        // Update ONLY the image field in the database
        $user->image = $newFileName;
        $user->save();

        return $newFileName;
    }


    /**
     * Deletes a user's avatar.
     *
     * @param \App\Models\User $user The user model.
     * @return void
     */
    public function deleteUserAvatar(User $user): void
    {
        if (!$user->image) {
            return; // Nothing to delete
        }

        $folderPath = 'users';

        // Delete the file from storage
        $this->deleteFile(filePath: $folderPath . '/' . $user->image, disk: 'public');

        // Update ONLY the image field in the database to null
        $user->image = null;
        $user->save();
    }

    public function proceedImage($file, string|null $oldFileName = null): bool|string
    {
        $folderPath = 'users';
        if ($oldFileName) {
            $image =  $this->updateFile(dir: $folderPath . '/', oldFile: $oldFileName, file: $file, disk: 'public');
        } else {
            $image =  $this->upload(dir: $folderPath . '/', file: $file, disk: 'public');
        }
        return $image;
    }

    public function proceedImageDelete($file, string|null $oldFileName = null)
    {
        $folderPath = 'users';
        return  $this->deleteFile(filePath: $folderPath . '/' . $oldFileName, disk: 'public');
    }
}
