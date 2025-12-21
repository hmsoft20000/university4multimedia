<?php

namespace App\Http\Requests\BusinessSetting;

use App\Http\Requests\MyRequest;
use Illuminate\Support\Facades\Auth;

class BusinessSettingRequest extends MyRequest
{

    static $imageKeys = [
        'company_logo',
        'default_category_image',
        'default_item_image',
        'default_user_image',
        'company_fav_icon',
        'footer_logo',
    ];


    /**
     * Prepare the data for validation.
     *
     * @return void
     */
    protected function prepareForValidation()
    {

        $deleteFlags = [];
        foreach (self::$imageKeys as $key) {
            $deleteFlags[] = "{$key}_delete_image";
        }

        foreach ($deleteFlags as $flag) {
            if ($this->has($flag)) {
                $this->merge([
                    $flag => filter_var($this->input($flag), FILTER_VALIDATE_BOOLEAN),
                ]);
            }
        }
    }

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return Auth::user()->isAdmin;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $baseRules = [
            'company_phone' => ['string', 'nullable'],
            'company_address' => ['string', 'nullable'],
            'company_name' => ['string', 'nullable'],
            'company_copyright_text' => ['string', 'nullable'],
            'lat' => ['string', 'nullable'],
            'long' => ['string', 'nullable'],
            'facebook_link' => ['string', 'url', 'nullable'],
            'twitter_link' => ['string', 'url', 'nullable'],
            'google_plus_link' => ['string', 'url', 'nullable'],
            'vimeo_link' => ['string', 'url', 'nullable'],
            'youtube_link' => ['string', 'url', 'nullable'],
            'pinterest_link' => ['string', 'url', 'nullable'],
            'linkedin_link' => ['string', 'url', 'nullable'],
            'instagram_link' => ['string', 'url', 'nullable'],
            'company_email' => ['string', 'email', 'nullable'],
            'company_whatsapp_number' => ['string', 'nullable'],
            'year_experiance' => ['string', 'nullable'],
            'currency_symbol' => ['string', 'nullable'],
            'currency_symbol_position' => ['string', 'nullable'],
            'company_work_hours' => ['string', 'nullable'],
            'telegram_boot_token' => ['string', 'nullable'],
        ];


        foreach (self::$imageKeys as $key) {
            $baseRules[$key] = ['file', 'nullable'];
            $baseRules["{$key}_delete_image"] = ['boolean', 'nullable'];
        }

        // Add 'sometimes' to all rules
        $rules = [];
        foreach ($baseRules as $key => $value) {
            array_unshift($value, 'sometimes');
            $rules[$key] = $value;
        }

        return $rules;
    }
}
