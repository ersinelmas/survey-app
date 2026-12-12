export function isSafeInternalPath(path: string | null): path is string {
    if (!path) return false;
    return path.startsWith('/') && !path.startsWith('//') && !path.includes('\\');
}

export function getSafeRedirectPath(path: string | null, fallback = '/'): string {
    return isSafeInternalPath(path) ? path : fallback;
}
