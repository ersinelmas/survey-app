import { Box, LinearProgress, Paper, Typography } from '@mui/material';
import { fontFamilyMono } from '../theme';

interface SurveyProgressBarProps {
    answeredCount: number;
    totalCount: number;
    stickyTop?: number;
}

function SurveyProgressBar({ answeredCount, totalCount, stickyTop = 76 }: SurveyProgressBarProps) {
    const percent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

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
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {answeredCount} / {totalCount} soru cevaplandı
                </Typography>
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
