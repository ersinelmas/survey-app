import type { SurveyReport } from '../types/survey';

export interface AnswerDistributionItem {
    label: string;
    count: number;
    percent: number;
}

export interface AnswerDistributionResult {
    items: AnswerDistributionItem[];
    shouldShowChart: boolean;
}

export function computeAnswerDistribution(
    userAnswers: { userEmail: string; answerText: string }[]
): AnswerDistributionResult {
    const total = userAnswers.length;
    if (total === 0) {
        return { items: [], shouldShowChart: false };
    }

    const counts = new Map<string, number>();
    let maxLabelLen = 0;

    for (const entry of userAnswers) {
        const label = entry.answerText?.trim() || '—';
        if (label.length > maxLabelLen) maxLabelLen = label.length;
        counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    const items: AnswerDistributionItem[] = Array.from(counts.entries())
        .map(([label, count]) => ({
            label,
            count,
            percent: Math.round((count / total) * 100),
        }))
        .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'tr'));

    const hasRepeatedAnswer = items.some((item) => item.count > 1);
    const shouldShowChart = hasRepeatedAnswer || (items.length <= 8 && maxLabelLen <= 80);

    return { items, shouldShowChart };
}

function escapeCsvCell(value: string): string {
    const normalized = value.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const safe = /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized;
    return `"${safe.replace(/"/g, '""')}"`;
}

export function exportReportToCsv(report: SurveyReport) {
    const headers = ['Soru No', 'Soru', 'Durum', 'Kullanıcı', 'Cevap'];
    const rows: string[] = [headers.map(escapeCsvCell).join(',')];

    report.questionSummaries.forEach((q, idx) => {
        const questionNo = String(idx + 1).padStart(2, '0');
        const status = q.isRemovedFromSurvey ? 'Anketten Çıkarıldı' : 'Aktif';
        if (q.userAnswers.length === 0) {
            rows.push([questionNo, q.questionText, status, '—', 'Henüz cevap yok'].map(escapeCsvCell).join(','));
        } else {
            for (const answer of q.userAnswers) {
                rows.push(
                    [questionNo, q.questionText, status, answer.userEmail, answer.answerText]
                        .map(escapeCsvCell)
                        .join(',')
                );
            }
        }
    });

    const csvContent = `\uFEFF${rows.join('\r\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const safeSlug =
        report.title
            .toLocaleLowerCase('tr')
            .replace(/[^a-z0-9ğüşıöç]+/gi, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 48) || 'anket';

    const link = document.createElement('a');
    link.href = url;
    link.download = `rapor-${safeSlug}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}
