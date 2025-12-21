import { useRef } from 'react';
import { Box } from '@mui/material';

interface OtpInputProps {
    length?: number;
    value: string;
    onChange: (value: string) => void;
}

export const OtpInput = ({ length = 6, value, onChange }: OtpInputProps) => {
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // التأكد من أن المصفوفة بطول 6 دائماً
    const valueArray = value.split('');
    // ملء الباقي بفراغات إذا كانت القيمة أقصر
    while (valueArray.length < length) {
        valueArray.push('');
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const val = e.target.value;

        // السماح بالأرقام فقط
        if (!/^\d*$/.test(val)) return;

        // أخذ الرقم الأخير فقط (في حال كتب المستخدم في حقل ممتلئ)
        const lastChar = val.substring(val.length - 1);

        const newValue = [...valueArray];
        newValue[index] = lastChar;

        const finalString = newValue.join('').substring(0, length);
        onChange(finalString);

        // التركيز على الحقل التالي إذا تم إدخال رقم
        if (lastChar && index < length - 1) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Backspace') {
            if (!valueArray[index] && index > 0) {
                // إذا كان الحقل الحالي فارغاً وضغط حذف، نعود للسابق ونحذفه
                const newValue = [...valueArray];
                newValue[index - 1] = '';
                onChange(newValue.join('').substring(0, length));
                inputRefs.current[index - 1]?.focus();
            } else {
                // حذف القيمة الحالية
                const newValue = [...valueArray];
                newValue[index] = '';
                onChange(newValue.join('').substring(0, length));
            }
        }
    };

    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text/plain').trim();

        // التحقق من أنها أرقام فقط
        if (!/^\d+$/.test(pastedData)) return;

        // قص النص ليناسب الطول
        const pastedValue = pastedData.slice(0, length);
        onChange(pastedValue);

        // التركيز على آخر خانة ممتلئة
        const focusIndex = Math.min(pastedValue.length, length - 1);
        inputRefs.current[focusIndex]?.focus();
    };

    return (
        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', direction: 'ltr' }}>
            {Array.from({ length }).map((_, index) => (
                <input
                    key={index}
                    ref={(el) => {
                        if (el) {
                            inputRefs.current[index] = el;
                        }
                    }}
                    type="text"
                    maxLength={1} // لمنع كتابة أكثر من رقم (لكن الـ Logic يعالجها أيضاً)
                    value={valueArray[index] || ''}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    onPaste={handlePaste}
                    className="w-12 h-12 text-center text-xl font-bold rounded-xl border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all bg-background text-text-main"
                    style={{
                        // نستخدم المتغيرات لضمان دعم الدارك مود
                        backgroundColor: 'var(--color-bg-paper)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-text-main)'
                    }}
                />
            ))}
        </Box>
    );
};