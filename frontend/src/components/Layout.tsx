import { useState, type ReactNode } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import {
    alpha, AppBar, Avatar, Box, Button, Chip, Container, Divider, Drawer, IconButton, Link, List,
    ListItemButton, ListItemIcon, ListItemText, Menu, MenuItem, Toolbar, Tooltip, Typography, useTheme,
} from '@mui/material';
import {
    AssignmentOutlined, Close, DarkModeOutlined, DashboardOutlined, EventAvailableOutlined,
    GavelOutlined, HelpOutlineOutlined, KeyboardArrowDown, LightModeOutlined, ListAltOutlined, Logout,
    Menu as MenuIcon, PersonOutlined, PolicyOutlined,
} from '@mui/icons-material';
import { useAuth } from '../context/useAuth';
import { useThemeMode } from '../context/useThemeMode';
import BrandLogo from './BrandLogo';

const navItems = [
    { label: 'Panel', path: '/dashboard', icon: <DashboardOutlined fontSize="small" /> },
    { label: 'Şablonlar', path: '/answer-templates', icon: <ListAltOutlined fontSize="small" /> },
    { label: 'Sorular', path: '/questions', icon: <HelpOutlineOutlined fontSize="small" /> },
    { label: 'Anketler', path: '/surveys', icon: <AssignmentOutlined fontSize="small" /> },
    { label: 'Doldurulacaklar', path: '/my-surveys', icon: <EventAvailableOutlined fontSize="small" /> },
];

function Layout({ children }: { children: ReactNode }) {
    const theme = useTheme();
    const { email, isAdmin, logout } = useAuth();
    const { mode, toggleMode } = useThemeMode();
    const navigate = useNavigate();
    const location = useLocation();
    const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);
    const [drawerOpen, setDrawerOpen] = useState(false);

    const handleLogout = () => {
        setMenuAnchor(null);
        setDrawerOpen(false);
        logout();
        navigate('/login');
    };

    const handleProfile = () => {
        setMenuAnchor(null);
        setDrawerOpen(false);
        navigate('/profile');
    };

    const avatarLetter = email ? email.charAt(0).toUpperCase() : '?';
    const activePath = [...navItems].reverse().find((t) => location.pathname.startsWith(t.path))?.path ?? '';
    const themeLabel = mode === 'dark' ? 'Aydınlık moda geç' : 'Karanlık moda geç';

    return (
        <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
            <Box
                component="a"
                href="#main-content"
                sx={{
                    position: 'absolute',
                    left: -9999,
                    top: 'auto',
                    width: 1,
                    height: 1,
                    overflow: 'hidden',
                    '&:focus': {
                        position: 'fixed',
                        left: 16,
                        top: 12,
                        width: 'auto',
                        height: 'auto',
                        px: 2,
                        py: 1,
                        borderRadius: 1,
                        bgcolor: 'primary.main',
                        color: 'primary.contrastText',
                        fontWeight: 600,
                        textDecoration: 'none',
                        zIndex: theme.zIndex.modal + 1,
                    },
                }}
            >
                İçeriğe atla
            </Box>

            <AppBar position="sticky">
                <Container maxWidth="lg">
                    <Toolbar disableGutters sx={{ minHeight: 64, justifyContent: 'space-between', gap: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, minWidth: 0 }}>
                            <IconButton
                                color="inherit"
                                aria-label="Navigasyon menüsünü aç"
                                onClick={() => setDrawerOpen(true)}
                                sx={{ display: { xs: 'inline-flex', md: 'none' }, mr: 0.5 }}
                            >
                                <MenuIcon />
                            </IconButton>
                            <Button
                                component={RouterLink}
                                to="/dashboard"
                                color="inherit"
                                sx={{ px: 1, minWidth: 0, borderRadius: 2 }}
                            >
                                <BrandLogo size="sm" />
                            </Button>
                        </Box>

                        <Box
                            component="nav"
                            aria-label="Ana menü"
                            sx={{
                                display: { xs: 'none', md: 'flex' },
                                alignItems: 'center',
                                gap: 0.5,
                            }}
                        >
                            {navItems.map((item) => {
                                const isActive = activePath === item.path;
                                return (
                                    <Button
                                        key={item.path}
                                        component={RouterLink}
                                        to={item.path}
                                        startIcon={item.icon}
                                        aria-current={isActive ? 'page' : undefined}
                                        sx={{
                                            px: 1.5,
                                            py: 0.85,
                                            fontSize: '0.875rem',
                                            fontWeight: isActive ? 600 : 500,
                                            color: isActive ? 'secondary.main' : 'text.secondary',
                                            bgcolor: isActive ? alpha(theme.palette.secondary.main, 0.1) : 'transparent',
                                            '&:hover': {
                                                bgcolor: isActive
                                                    ? alpha(theme.palette.secondary.main, 0.14)
                                                    : alpha(theme.palette.text.primary, 0.05),
                                                color: isActive ? 'secondary.main' : 'text.primary',
                                            },
                                        }}
                                    >
                                        {item.label}
                                    </Button>
                                );
                            })}
                        </Box>

                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                            <Tooltip title={themeLabel}>
                                <IconButton
                                    onClick={toggleMode}
                                    aria-label={themeLabel}
                                    size="small"
                                    sx={{
                                        border: '1px solid',
                                        borderColor: 'divider',
                                        borderRadius: 2,
                                        p: 0.9,
                                        color: 'text.secondary',
                                        '&:hover': { color: 'text.primary' },
                                    }}
                                >
                                    {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                                </IconButton>
                            </Tooltip>

                            <Button
                                color="inherit"
                                aria-label="Kullanıcı menüsü"
                                aria-haspopup="menu"
                                aria-expanded={!!menuAnchor}
                                onClick={(e) => setMenuAnchor(e.currentTarget)}
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 1,
                                    minWidth: 0,
                                    borderRadius: 2,
                                    px: 1,
                                    py: 0.6,
                                    border: '1px solid',
                                    borderColor: 'divider',
                                }}
                            >
                                <Avatar
                                    sx={{
                                        width: 28,
                                        height: 28,
                                        bgcolor: 'secondary.main',
                                        color: 'secondary.contrastText',
                                        fontSize: 13,
                                        fontWeight: 700,
                                        flexShrink: 0,
                                    }}
                                >
                                    {avatarLetter}
                                </Avatar>
                                <Typography
                                    variant="body2"
                                    noWrap
                                    sx={{
                                        display: { xs: 'none', sm: 'block' },
                                        maxWidth: 160,
                                        fontWeight: 500,
                                    }}
                                >
                                    {email}
                                </Typography>
                                <KeyboardArrowDown sx={{ fontSize: 18, color: 'text.secondary' }} />
                            </Button>

                            <Menu
                                anchorEl={menuAnchor}
                                open={!!menuAnchor}
                                onClose={() => setMenuAnchor(null)}
                                slotProps={{ paper: { sx: { minWidth: 220, mt: 1 } } }}
                            >
                                <Box sx={{ px: 2, py: 1.25 }}>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                                        {email}
                                    </Typography>
                                    {isAdmin && (
                                        <Chip label="Yönetici" size="small" color="secondary" sx={{ mt: 0.75, height: 20, fontSize: '0.7rem' }} />
                                    )}
                                </Box>
                                <Divider />
                                <MenuItem onClick={handleProfile} sx={{ mt: 0.5 }}>
                                    <ListItemIcon>
                                        <PersonOutlined fontSize="small" />
                                    </ListItemIcon>
                                    Profilim
                                </MenuItem>
                                <MenuItem
                                    onClick={() => {
                                        setMenuAnchor(null);
                                        navigate('/privacy');
                                    }}
                                >
                                    <ListItemIcon>
                                        <PolicyOutlined fontSize="small" />
                                    </ListItemIcon>
                                    Gizlilik Politikası
                                </MenuItem>
                                <MenuItem
                                    onClick={() => {
                                        setMenuAnchor(null);
                                        navigate('/terms');
                                    }}
                                >
                                    <ListItemIcon>
                                        <GavelOutlined fontSize="small" />
                                    </ListItemIcon>
                                    Kullanım Koşulları
                                </MenuItem>
                                <Divider />
                                <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
                                    <ListItemIcon sx={{ color: 'error.main' }}>
                                        <Logout fontSize="small" />
                                    </ListItemIcon>
                                    Çıkış Yap
                                </MenuItem>
                            </Menu>
                        </Box>
                    </Toolbar>
                </Container>
            </AppBar>

            <Drawer anchor="left" open={drawerOpen} onClose={() => setDrawerOpen(false)}>
                <Box sx={{ width: 280, height: '100%', display: 'flex', flexDirection: 'column' }} role="presentation">
                    <Box sx={{ px: 2, py: 1.75, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <BrandLogo size="sm" />
                        <IconButton aria-label="Menüyü kapat" onClick={() => setDrawerOpen(false)} size="small">
                            <Close fontSize="small" />
                        </IconButton>
                    </Box>
                    <Divider />
                    <Box sx={{ px: 2, py: 1.5, bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                        <Typography variant="caption" color="text.secondary">
                            Oturum
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                            {email}
                        </Typography>
                    </Box>
                    <Divider />
                    <List sx={{ px: 1, py: 1.5, flexGrow: 1 }}>
                        {navItems.map((item) => {
                            const selected = activePath === item.path;
                            return (
                                <ListItemButton
                                    key={item.path}
                                    selected={selected}
                                    onClick={() => {
                                        setDrawerOpen(false);
                                        navigate(item.path);
                                    }}
                                    sx={{
                                        borderRadius: 2,
                                        mb: 0.5,
                                        color: selected ? 'secondary.main' : 'text.primary',
                                        '&.Mui-selected': {
                                            bgcolor: alpha(theme.palette.secondary.main, 0.12),
                                            color: 'secondary.main',
                                        },
                                    }}
                                >
                                    <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>{item.icon}</ListItemIcon>
                                    <ListItemText primary={item.label} slotProps={{ primary: { sx: { fontWeight: selected ? 600 : 500 } } }} />
                                </ListItemButton>
                            );
                        })}
                    </List>
                    <Divider />
                    <List sx={{ px: 1, py: 1 }}>
                        <ListItemButton onClick={toggleMode} sx={{ borderRadius: 2 }}>
                            <ListItemIcon sx={{ minWidth: 36 }}>
                                {mode === 'dark' ? <LightModeOutlined fontSize="small" /> : <DarkModeOutlined fontSize="small" />}
                            </ListItemIcon>
                            <ListItemText primary={themeLabel} />
                        </ListItemButton>
                        <ListItemButton onClick={handleProfile} sx={{ borderRadius: 2 }}>
                            <ListItemIcon sx={{ minWidth: 36 }}>
                                <PersonOutlined fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary="Profilim" />
                        </ListItemButton>
                        <ListItemButton onClick={handleLogout} sx={{ borderRadius: 2, color: 'error.main' }}>
                            <ListItemIcon sx={{ minWidth: 36, color: 'error.main' }}>
                                <Logout fontSize="small" />
                            </ListItemIcon>
                            <ListItemText primary="Çıkış Yap" />
                        </ListItemButton>
                    </List>
                </Box>
            </Drawer>

            <Container
                component="main"
                id="main-content"
                tabIndex={-1}
                maxWidth="lg"
                sx={{ py: { xs: 2.5, sm: 4 }, outline: 'none', flexGrow: 1 }}
            >
                {children}
            </Container>

            <Box
                component="footer"
                sx={{
                    borderTop: '1px solid',
                    borderColor: 'divider',
                    py: 2,
                    px: 2,
                    mt: 4,
                }}
            >
                <Container
                    maxWidth="lg"
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 1,
                    }}
                >
                    <Typography variant="caption" color="text.secondary">
                        Survey App · Anket ve geri bildirim platformu
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                        <Link component={RouterLink} to="/terms" variant="caption" color="text.secondary" underline="hover">
                            Kullanım Koşulları
                        </Link>
                        <Typography variant="caption" color="text.secondary">
                            ·
                        </Typography>
                        <Link component={RouterLink} to="/privacy" variant="caption" color="text.secondary" underline="hover">
                            Gizlilik Politikası
                        </Link>
                    </Box>
                </Container>
            </Box>
        </Box>
    );
}

export default Layout;
