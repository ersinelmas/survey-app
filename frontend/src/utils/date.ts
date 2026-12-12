export function formatDate(isoDate: string): string {
    if (!isoDate || isoDate.length < 10) return '—';
    const [year, month, day] = isoDate.slice(0, 10).split('-');
    if (!year || !month || !day) return '—';
    return `${day}.${month}.${year}`;
}

export function getLocalTodayDateString(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

export function daysUntilUtc(isoDate: string): number {
    const endMs = Date.parse(isoDate);
    if (Number.isNaN(endMs)) return 0;
    return Math.ceil((endMs - Date.now()) / (1000 * 60 * 60 * 24));
}
