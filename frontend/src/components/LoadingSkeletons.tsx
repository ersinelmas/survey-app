import {
    Box, Card, CardContent, Grid, Paper, Skeleton, Table, TableBody, TableCell, TableContainer,
    TableHead, TableRow,
} from '@mui/material';

export function TableSkeleton({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) {
    return (
        <Paper sx={{ overflow: 'hidden' }}>
            <TableContainer>
                <Table>
                    <TableHead>
                        <TableRow>
                            {Array.from({ length: columns }).map((_, idx) => (
                                <TableCell key={idx}>
                                    <Skeleton variant="text" width="60%" height={20} />
                                </TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {Array.from({ length: rows }).map((_, rowIdx) => (
                            <TableRow key={rowIdx}>
                                {Array.from({ length: columns }).map((__, colIdx) => (
                                    <TableCell key={colIdx}>
                                        <Skeleton variant="text" width={colIdx === 0 ? '75%' : '50%'} height={22} />
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </Paper>
    );
}

export function CardGridSkeleton({ count = 3 }: { count?: number }) {
    return (
        <Grid container spacing={2}>
            {Array.from({ length: count }).map((_, idx) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={idx}>
                    <Card>
                        <CardContent>
                            <Skeleton variant="text" width="70%" height={28} sx={{ mb: 1 }} />
                            <Skeleton variant="text" width="95%" height={20} />
                            <Skeleton variant="text" width="80%" height={20} sx={{ mb: 2 }} />
                            <Skeleton variant="rounded" width={150} height={24} sx={{ mb: 2 }} />
                            <Skeleton variant="rounded" width={120} height={34} />
                        </CardContent>
                    </Card>
                </Grid>
            ))}
        </Grid>
    );
}

export function SurveyFormSkeleton() {
    return (
        <Box sx={{ maxWidth: 740, mx: 'auto' }}>
            <Skeleton variant="text" width="55%" height={36} sx={{ mb: 1 }} />
            <Skeleton variant="text" width="80%" height={22} sx={{ mb: 3 }} />
            <Skeleton variant="rounded" width="100%" height={52} sx={{ mb: 3 }} />
            {Array.from({ length: 3 }).map((_, idx) => (
                <Paper key={idx} sx={{ p: 3, mb: 2 }}>
                    <Skeleton variant="text" width={90} height={20} sx={{ mb: 1 }} />
                    <Skeleton variant="text" width="75%" height={26} sx={{ mb: 2 }} />
                    <Skeleton variant="rounded" width="100%" height={44} sx={{ mb: 1 }} />
                    <Skeleton variant="rounded" width="100%" height={44} />
                </Paper>
            ))}
        </Box>
    );
}

export function ReportSkeleton() {
    return (
        <Box>
            <Skeleton variant="rounded" width="100%" height={164} sx={{ mb: 3 }} />
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Skeleton variant="rounded" width="100%" height={110} />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Skeleton variant="rounded" width="100%" height={110} />
                </Grid>
            </Grid>
            <Skeleton variant="rounded" width="100%" height={220} />
        </Box>
    );
}

export function DashboardSkeleton() {
    return (
        <Box>
            <Grid container spacing={2} sx={{ mb: 4 }}>
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Grid size={{ xs: 6, md: 3 }} key={idx}>
                        <Skeleton variant="rounded" width="100%" height={108} />
                    </Grid>
                ))}
            </Grid>
            <Grid container spacing={2}>
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Grid size={{ xs: 12, sm: 6, md: 3 }} key={idx}>
                        <Skeleton variant="rounded" width="100%" height={165} />
                    </Grid>
                ))}
            </Grid>
        </Box>
    );
}
