<?php

namespace App\Repositories\Eloquent;

use App\Models\BusinessSetting;
use App\Repositories\Contracts\BusinessSettingRepositoryInterface;
use App\Traits\FileManagerTrait;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Storage;

class BusinessSettingRepository implements BusinessSettingRepositoryInterface
{

    use FileManagerTrait;


    public static $defaultImages = [
        'default_brand_image',
        'default_category_image',
        'default_property_image',
        'default_city_image',
        'default_item_image',
        'default_service_image',
        'default_feature_image',
        'default_statistic_image',
        'default_blog_image',
        'default_rewad_image',
        'default_partner_image',
        'default_portfolio_image',
        'default_sponsor_image',
        'default_team_image',
        'default_slider_image',
        'default_portfolio_image',
        'default_user_image',
    ];

    public function __construct(protected BusinessSetting $model) {}

    public function find(string $id): ?BusinessSetting
    {
        return $this->model->where('id', $id)->first();
    }

    public function all(): array
    {

        $envAppName =  strtolower(config('app.name'));

        $web_config = [];
        $this->model->select(['type', 'value'])->get()->each(function ($item) use (&$web_config) {
            $web_config[$item['type']] = $item['value'];
        });

        /** @var \Illuminate\Filesystem\FilesystemAdapter $publicDisk */
        $publicDisk = Storage::disk('public');

        $defaultImageFolderUrl = $publicDisk->url(DEFAULTS_IMAGE_NAME);

        if (isset($web_config['company_logo'])) {
            $web_config['company_logo_url'] = $publicDisk->url($web_config['company_logo']);
        }
        if (isset($web_config['company_fav_icon'])) {
            $web_config['company_fav_icon_url'] = $publicDisk->url($web_config['company_fav_icon']);
        }
        if (isset($web_config['footer_logo'])) {
            $web_config['footer_logo_url'] = $publicDisk->url($web_config['footer_logo']);
        }

        if (isset($web_config['about_us_image'])) {
            $web_config['about_us_image'] = $publicDisk->url(ABOUT_IMAGE_NAME . '/' . $web_config['about_us_image']);
        }

        if (isset($web_config['company_name'])) {
            Config::set('app.name', $web_config['company_name']);
            // chnage  email from MAIL_FROM_NAME
            Config::set('mail.from.name', $web_config['company_name']);
        }

        foreach (static::$defaultImages as $key) {
            if (isset($web_config[$key])) {
                $image = $defaultImageFolderUrl . "/" . $web_config[$key];
                if (filter_var($image, FILTER_VALIDATE_URL)) {
                    $web_config[$key] = $image;
                }
            }
        }


        if (isset($web_config['cookie_setting'])) {
            $web_config['cookie_setting'] = (array) json_decode($web_config['cookie_setting']);
        }
        $web_config['asset_url'] = $publicDisk->url("");





        $onlyKeys = [
            'company_logo',
            'company_logo_url',
            'company_name',
            'company_phone',
            'company_email',
            'company_address',
        ];
        return collect($web_config)->only($onlyKeys)->toArray();
    }

    public function update(string $id, array $data): bool
    {
        return $this->model->where('id', $id)->update($data);
    }

    // public function updateAll(array $data)
    // {

    //     $imagesKeys = [
    //         'company_logo',
    //         'company_fav_icon',
    //         'footer_logo',
    //     ];
    //     $updateData = collect($data)->except($imagesKeys)->toArray();

    //     foreach ($imagesKeys as $key) {
    //         if (array_key_exists($key, $data)) {
    //             $company_logo = $data[$key];
    //             $image = $this->handelImage($key, $company_logo, is_null($company_logo));
    //             if (isset($image)) $updateData[$key] = $image;
    //         }
    //     }

    //     foreach ($updateData as $key => $value) {
    //         $this->model->where('type', $key)->update(['value' => $value]);
    //     }
    // }

    public function updateAll(array $data)
    {
        $imagesKeys = [
            'company_logo',
            'company_fav_icon',
            'footer_logo',
            ...static::$defaultImages
        ];
        $updateData = collect($data)->except($imagesKeys)->toArray();

        foreach ($imagesKeys as $key) {
            $deleteKey =  $key . "_delete_image";
            $oldImage = BusinessSetting::where(['type' => $key])->select('value')->first()?->value;

            // Check if an image is provided in the request
            if (array_key_exists($key, $data) && $data[$key] instanceof \Illuminate\Http\UploadedFile) {
                $fileName = $this->updateAndUploadFile($key, $data[$key], $oldImage);
                $updateData[$key] = $fileName;
            }
            // Check for an explicit deletion request
            else if (array_key_exists($deleteKey, $data) && $data[$deleteKey] == true) {
                if ($oldImage) {
                    $this->deleteFileByFolderAndName($key, $oldImage);
                }
                $updateData[$key] = null;
            }
        }

        foreach ($updateData as $key => $value) {
            $this->model->where('type', $key)->update(['value' => $value]);
        }
    }

    public function updateAndUploadFile($key, $file, string|null $oldFileName = null): bool|string
    {
        $folder = static::getImageFolder($key);
        return $oldFileName
            ? $this->updateFile("$folder/", $oldFileName, $file, disk: 'public')
            : $this->upload("$folder/", $file, disk: 'public');
    }
    public function deleteFileByFolderAndName($key, $file)
    {
        $folder = static::getImageFolder($key);
        return $this->deleteFile($folder . '/' . $file, disk: 'public');
    }
    /** 
     * upload image or delete it.
     * @return string|null image  url or null
     */
    public function handelImage($key, $image, $deleteImage): string|null
    {
        $oldImage =  BusinessSetting::where(['type' => $key])->select('value')->first()?->value;
        $hasOldImage = is_null($oldImage);

        if (isset($image) && $deleteImage == false) {
            // new or update
            $fileName = $this->proceedImage($key, file: $image, oldFileName: $oldImage);
            $image = $fileName;
        } else if ($hasOldImage == true && $deleteImage == true) {
            // delete image.
            $this->proceedImageDelete($key, $oldImage);
            $image = null;
        }

        return $image;
    }

    public static function getImageFolder($key)
    {
        $folder = IMAGE_NAME;
        if (str_starts_with($key, 'default_')) {
            $folder = DEFAULTS_IMAGE_NAME;
        } else {
            switch ($key) {
                case 'company_logo':
                case 'company_fav_icon':
                case 'footer_logo':
                    $folder = IMAGE_NAME;
                    break;
                case 'about_us_image':
                    $folder = ABOUT_IMAGE_NAME;
                default:
                    # code...
                    break;
            }
        }
        return $folder;
    }

    public function proceedImage($key, $file, string|null $oldFileName = null): bool|string
    {
        $folder = static::getImageFolder($key);
        return $oldFileName
            ? $this->updateFile("$folder/", $oldFileName, $file, disk: 'public')
            : $this->upload("$folder/", $file, disk: 'public');
    }

    public function proceedImageDelete($key, $file)
    {
        $folder = static::getImageFolder($key);

        return $this->deleteFile($folder . '/' . $file, disk: 'public');
    }
}
