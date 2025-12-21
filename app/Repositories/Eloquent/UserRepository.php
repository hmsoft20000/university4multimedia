<?php

namespace App\Repositories\Eloquent;

use App\Models\Ticket\SupportTicket;
use App\Models\User;
use App\Repositories\Contracts\UserRepositoryInterface;
use App\Traits\FileManagerTrait;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

class UserRepository implements UserRepositoryInterface
{
    use FileManagerTrait;

    public function __construct(
        private readonly User $model,
    ) {}


    public function store(array $data): Model
    {
        $createData = collect($data);

        DB::beginTransaction();
        $createdModel = $this->model->create($createData->toArray());
        DB::commit();

        return $createdModel;
    }

    public function show(Model $model): Model
    {
        return $model;
    }

    public function updateStatus(Model $model, array $data): Model
    {
        $model->update($data);
        return $model->refresh();
    }

    public function update(Model $model, array $data): Model
    {
        $updateData = Arr::except($data, []);
        if (isset($data['password'])) {
            $updateData['password'] = Hash::make($data['password']);
        }
        $model->update($updateData);
        $model->refresh();
        return $model;
    }


    public function delete(Model $model): bool
    {
        $model->delete();
        $filePath = USERS_IMAGE_NAME . '/' . $model->image;
        $this->deleteFile(filePath: $filePath, disk: 'public');
        return true;
    }

    public function destroy(Model $model): bool
    {
        $model->forceDelete();
        $filePath = USERS_IMAGE_NAME . '/' . $model->image;
        $this->deleteFile(filePath: $filePath, disk: 'public');
        return true;
    }

    public function checkOldPassword(User $user, string $oldPassword): bool
    {
        return Hash::check($oldPassword, $user->password);
    }

    public function updateInfo(User $user, array $data): bool
    {
        if (isset($data['image']) && $data['image'] instanceof UploadedFile) {
            if ($user->image) {
                Storage::disk('public')->delete($user->image);
            }
            $path = $data['image']->store('images', 'public');
            $data['image'] = $path;
        } else {
            unset($data['image']);
        }

        return $user->update($data);
    }
    public function updatePassword(User $user, string $newPassword): bool
    {
        $user->password = Hash::make($newPassword);
        return $user->save();
    }

    public function proceedImage($file, string|null $oldFileName = null): bool|string
    {
        $folderPath = USERS_IMAGE_NAME;
        if ($oldFileName) {
            $image =  $this->updateFile(dir: $folderPath . '/', oldFile: $oldFileName, file: $file, disk: 'public');
        } else {
            $image =  $this->upload(dir: $folderPath . '/', file: $file, disk: 'public');
        }
        return $image;
    }

    public function proceedImageDelete($file)
    {
        $folderPath = USERS_IMAGE_NAME;
        return  $this->deleteFile(filePath: $folderPath . '/' . $file, disk: 'public');
    }
}
