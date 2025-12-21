<?php

namespace App\Repositories\Eloquent;

use App\Models\Company;
use App\Repositories\Contracts\CompanyRepositoryInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Hash;

class CompanyRepository implements CompanyRepositoryInterface
{

    public function __construct(
        private readonly Company $model,
    ) {}

    public function store(array $data): Model
    {
        $model = $this->model->create($data);

        // generate admin data..
        $adminData = Arr::except($data['admin'], ['password', 'password_confirmation']);
        $adminData['password'] = Hash::make($data['admin']['password']);
        $adminData['company_id'] = $model->id;
        $adminData['type'] = 'admin_client';

        // save  admin data..
        $admin = $model->admin()->create($adminData);

        // update company admin id..
        $model->update(['admin_id' => $admin->id]);

        return $this->show($model);
    }

    public function update(Model $model, array $data): Model
    {
        $model->update($data);

        if (array_key_exists('admin', $data)) {

            // generate admin data..
            $adminData = Arr::except($data['admin'], ['password', 'password_confirmation']);

            if (array_key_exists('password', $data['admin'])) {
                $adminData['password'] = Hash::make($data['admin']['password']);
            }

            if (array_key_exists('password', $data['admin'])) {
                $adminData['password'] = Hash::make($data['admin']['password']);
            }

            // update admin data..
            $model->admin()->update($adminData);
        }
        return $this->show($model);
    }

    public function show(Model $model): Model
    {
        return $model;
    }


    public function destroy(Model $model): bool
    {
        if ($model->tickets()->exists()) {
            throw new HttpResponseException(
                errorResponse(
                    message: 'لا يمكن حذف الشركة لوجود تذاكر دعم مرتبطة بها.',
                    state: 403,
                )
            );
        }
        return $model->delete();
    }

    public function delete(Model $model): bool
    {
        if ($model->tickets()->exists()) {
            throw new HttpResponseException(

                errorResponse(
                    message: 'لا يمكن حذف الشركة لوجود تذاكر دعم مرتبطة بها.',
                    state: 403,
                )
            );
        }
        return $model->delete();
    }
}
