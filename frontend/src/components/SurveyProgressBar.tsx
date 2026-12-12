import { Box, LinearProgress, Paper, Typography } from '@mui/material';
import { fontFamilyMono } from '../theme';

interface SurveyProgressBarProps {
    answeredCount: number;
    totalCount: number;
    requiredAnsweredCount?: number;
    requiredTotalCount?: number;
    stickyTop?: number;
}

function SurveyProgressBar({
    answeredCount,
    totalCount,
    requiredAnsweredCount,
    requiredTotalCount,
    stickyTop = 76,
}: SurveyProgressBarProps) {
    const percent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;
    const showRequiredSummary =
        requiredTotalCount !== undefined &&
        requiredAnsweredCount !== undefined &&
        requiredTotalCount < totalCount;

    return (
        <Paper
            sx={{
                position: 'sticky',
                top: stickyTop,
                zIndex: 10,
                p: 2,
                mb: 3,
                borderRadius: 2,
            }}
        >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, mb: 1, flexWrap: 'wrap' }}>
                <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1.25, flexWrap: 'wrap' }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                        {answeredCount} / {totalCount} soru cevaplandı
                    </Typography>
                    {showRequiredSummary && (
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: fontFamilyMono }}>
                            ({requiredAnsweredCount} / {requiredTotalCount} zorunlu)
                        </Typography>
                    )}
                </Box>
                <Typography
                    variant="body2"
                    sx={{
                        fontFamily: fontFamilyMono,
                        fontWeight: 600,
                        color: percent === 100 ? 'secondary.main' : 'text.secondary',
                    }}
                >
                    %{percent}
                </Typography>
            </Box>
            <LinearProgress
                variant="determinate"
                value={percent}
                color="secondary"
                aria-label="Anket doldurma ilerlemesi"
                sx={{ height: 6, borderRadius: 3 }}
            />
        </Paper>
    );
}

export default SurveyProgressBar;
