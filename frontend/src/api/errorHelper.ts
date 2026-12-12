import axios from 'axios';

interface ApiErrorPayload {
    message?: string;
    errors?: Record<string, string[]>;
}

export function extractErrorMessage(err: unknown): string {
    if (axios.isAxiosError<ApiErrorPayload>(err)) {
        if (err.code === 'ECONNABORTED') {
            return 'İstek zaman aşımına uğradı. Lütfen tekrar deneyin.';
        }

        if (!err.response) {
            return 'Sunucuya ulaşılamıyor. İnternet bağlantınızı kontrol edin.';
        }

        if (err.response.status === 429) {
            return 'Çok fazla istek gönderdiniz. Lütfen bir süre bekleyip tekrar deneyin.';
        }

        const data = err.response.data;
        if (data?.message) return data.message;

        if (data?.errors) {
            const firstField = Object.keys(data.errors)[0];
            const firstMessage = firstField ? data.errors[firstField]?.[0] : undefined;
            if (firstMessage) return firstMessage;
        }
    }

    return 'Beklenmeyen bir hata oluştu.';
}
