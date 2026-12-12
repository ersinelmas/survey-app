import { useEffect } from 'react';

export function useDocumentTitle(title?: string) {
    useEffect(() => {
        document.title = title ? `${title} · Survey App` : 'Survey App';
    }, [title]);
}
