import { useMediaQuery, useTheme } from '@mui/material';
import { fontFamilyMono } from '../theme';

function CompletionRing({ percent, size = 120 }: { percent: number; size?: number }) {
    const theme = useTheme();
    const reduceMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
    const strokeWidth = size * 0.09;
    const radius = (size - strokeWidth) / 2;
    const circumference = 2 * Math.PI * radius;
    const clamped = Math.min(Math.max(percent, 0), 100);
    const offset = circumference * (1 - clamped / 100);
    const center = size / 2;

    return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Tamamlanma oranı yüzde ${clamped}`}>
            <circle cx={center} cy={center} r={radius} stroke={theme.palette.divider} strokeWidth={strokeWidth} fill="none" />
            <circle
                cx={center}
                cy={center}
                r={radius}
                stroke={theme.palette.secondary.main}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                transform={`rotate(-90 ${center} ${center})`}
                style={{ transition: reduceMotion ? 'none' : 'stroke-dashoffset 0.4s ease' }}
            />
            <text
                x={center}
                y={center}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily={fontFamilyMono}
                fontSize={size * 0.2}
                fontWeight={600}
                fill={theme.palette.text.primary}
            >
                %{clamped}
            </text>
        </svg>
    );
}

export default CompletionRing;
