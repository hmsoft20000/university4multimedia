import type { UseFormSetError } from 'react-hook-form';
import { AxiosError } from 'axios';

/**
 * دالة عامة لمعالجة أخطاء الـ Backend (422)
 * @param error كائن الخطأ القادم من الـ Catch
 * @param setError دالة setError الخاصة بـ React Hook Form
 * @param genericMessage (اختياري) رسالة عامة في حال لم يكن الخطأ 422
 */
export const handleFormErrors = (
    error: unknown,
    setError: UseFormSetError<any>,
    genericMessage: string = "An unexpected error occurred"
) => {
    // التحقق من أن الخطأ هو AxiosError
    if (error instanceof AxiosError && error.response) {

        // الحالة 1: خطأ في البيانات المدخلة (Validation Error 422)
        if (error.response.status === 422) {
            const apiErrors = error.response.data.errors || error.response.data;

            // apiErrors شكله: { "first_name": ["Error msg"], "admin.email": ["Error msg"] }

            Object.keys(apiErrors).forEach((field) => {
                // نأخذ أول رسالة خطأ في المصفوفة
                const message = Array.isArray(apiErrors[field])
                    ? apiErrors[field][0]
                    : apiErrors[field];

                // نقوم بتعيين الخطأ للحقل المناسب في الـ Form
                // field هنا يجب أن يطابق الـ name في الـ Controller (مثلاً: 'email' أو 'admin.email')
                setError(field, {
                    type: 'server',
                    message: message,
                });
            });

            return; // توقف هنا، لقد عالجنا الأخطاء
        }
    }

    // الحالة 2: أخطاء أخرى (500, 403, Network Error)
    // يفضل هنا استخدام مكتبة Toast مثل react-hot-toast أو notistack
    alert(genericMessage); // استبدل هذا بـ Toast notification
    console.error("API Error:", error);
};