import { useEffect, useState } from 'react';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Divider,
  IconButton,
  InputBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
  alpha,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Brightness4 as DarkIcon,
  Brightness7 as LightIcon,
  Check as CheckIcon,
  Logout as LogoutIcon,
  Menu as MenuIcon,
  Notifications as NotificationsIcon,
  Search as SearchIcon,
  Settings as SettingsIcon,
  SwapHoriz as SwitchRoleIcon,
} from '@mui/icons-material';
import { logout, switchRole } from '../../store/authSlice';
import {
  fetchNotifications,
  markAllAsRead,
  markAsRead,
} from '../../store/notificationSlice';
import { toggleDarkMode, toggleSidebar } from '../../store/uiSlice';
import { ROLE_HOME, ROLE_LABELS } from '../../utils/constants';

const Header = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const theme = useTheme();
  const user = useSelector((state) => state.auth.user);
  const roles = useSelector((state) => state.auth.roles);
  const activeRole = useSelector((state) => state.auth.activeRole);
  const darkMode = useSelector((state) => state.ui.darkMode);
  const { items, unreadCount } = useSelector((state) => state.notifications);

  const [profileAnchor, setProfileAnchor] = useState(null);
  const [notifAnchor, setNotifAnchor] = useState(null);
  const [search, setSearch] = useState('');

  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const showSearch = useMediaQuery(theme.breakpoints.up('md'));

  useEffect(() => {
    dispatch(fetchNotifications({ limit: 20 }));
  }, [dispatch]);

  const initials = (() => {
    const name = user?.full_name || user?.email || 'U';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase();
  })();

  const handleSearch = (event) => {
    event.preventDefault();
    if (search.trim()) navigate(`/search?q=${encodeURIComponent(search.trim())}`);
  };

  const handleSwitchRole = async (role) => {
    if (role === activeRole) return;
    try {
      await dispatch(switchRole(role)).unwrap();
      navigate(ROLE_HOME[role] || '/');
    } catch {
      // error is surfaced in auth state
    }
  };

  const handleLogout = async () => {
    setProfileAnchor(null);
    await dispatch(logout());
    navigate('/auth/login');
  };

  return (
    <AppBar
      position="sticky"
      color="default"
      elevation={1}
      sx={{ bgcolor: 'background.paper', zIndex: theme.zIndex.drawer + 1 }}
    >
      <Toolbar sx={{ gap: { xs: 0.5, sm: 1, md: 2 }, minHeight: { xs: 56, sm: 64 } }}>
        <IconButton edge="start" onClick={() => dispatch(toggleSidebar())} aria-label="Toggle navigation">
          <MenuIcon />
        </IconButton>

        {showSearch && (
          <Box
            component="form"
            onSubmit={handleSearch}
            sx={{
              display: 'flex',
              alignItems: 'center',
              bgcolor: alpha(theme.palette.primary.main, 0.06),
              borderRadius: 2,
              px: 1.5,
              py: 0.5,
              maxWidth: 380,
              flex: 1,
            }}
          >
            <SearchIcon fontSize="small" sx={{ color: 'text.secondary', mr: 1 }} />
            <InputBase
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search providers and services"
              sx={{ flex: 1, fontSize: '0.875rem' }}
            />
          </Box>
        )}

        <Box sx={{ flexGrow: 1 }} />

        {roles.length > 1 && !isMobile && (
          <Button
            size="small"
            startIcon={<SwitchRoleIcon />}
            onClick={(event) => setProfileAnchor(event.currentTarget)}
            sx={{ textTransform: 'none' }}
          >
            {ROLE_LABELS[activeRole] || activeRole}
          </Button>
        )}

        <Tooltip title={darkMode ? 'Light mode' : 'Dark mode'}>
          <IconButton onClick={() => dispatch(toggleDarkMode())}>
            {darkMode ? <LightIcon /> : <DarkIcon />}
          </IconButton>
        </Tooltip>

        <IconButton onClick={(event) => setNotifAnchor(event.currentTarget)}>
          <Badge badgeContent={unreadCount} color="error">
            <NotificationsIcon />
          </Badge>
        </IconButton>

        <IconButton onClick={(event) => setProfileAnchor(event.currentTarget)}>
          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main', fontSize: 14 }}>
            {initials}
          </Avatar>
        </IconButton>
      </Toolbar>

      <Menu
        anchorEl={notifAnchor}
        open={Boolean(notifAnchor)}
        onClose={() => setNotifAnchor(null)}
        PaperProps={{ sx: { width: 360, maxHeight: 420 } }}
      >
        <Box sx={{ px: 2, py: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="subtitle2">Notifications</Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={() => dispatch(markAllAsRead())}>
              Mark all read
            </Button>
          )}
        </Box>
        <Divider />
        {items.length === 0 && (
          <MenuItem disabled>
            <ListItemText primary="No notifications yet" />
          </MenuItem>
        )}
        {items.slice(0, 8).map((item) => (
          <MenuItem
            key={item.id}
            onClick={() => {
              if (!item.is_read) dispatch(markAsRead(item.id));
              setNotifAnchor(null);
              if (item.data?.path) navigate(item.data.path);
            }}
            sx={{ whiteSpace: 'normal', alignItems: 'flex-start' }}
          >
            <ListItemText
              primary={item.title_en || item.title_am || 'Notification'}
              secondary={item.body_en || item.body_am || ''}
              primaryTypographyProps={{ variant: 'body2', fontWeight: item.is_read ? 400 : 600 }}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => { setNotifAnchor(null); navigate('/notifications'); }}>
          <ListItemText primary="View all" />
        </MenuItem>
      </Menu>

      <Menu
        anchorEl={profileAnchor}
        open={Boolean(profileAnchor)}
        onClose={() => setProfileAnchor(null)}
      >
        <Box sx={{ px: 2, py: 1 }}>
          <Typography variant="subtitle2">{user?.full_name}</Typography>
          <Typography variant="caption" color="text.secondary">
            {user?.email || user?.phone}
          </Typography>
        </Box>
        <Divider />
        {roles.length > 1 && (
          <>
            <Typography variant="caption" sx={{ px: 2, py: 0.5, display: 'block', color: 'text.secondary' }}>
              Switch role
            </Typography>
            {roles.map((role) => (
              <MenuItem key={role} onClick={() => { setProfileAnchor(null); handleSwitchRole(role); }}>
                <ListItemIcon>{role === activeRole ? <CheckIcon fontSize="small" /> : null}</ListItemIcon>
                <ListItemText primary={ROLE_LABELS[role] || role} />
              </MenuItem>
            ))}
            <Divider />
          </>
        )}
        <MenuItem onClick={() => { setProfileAnchor(null); navigate('/settings'); }}>
          <ListItemIcon><SettingsIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Settings" />
        </MenuItem>
        <MenuItem onClick={handleLogout}>
          <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Sign out" />
        </MenuItem>
      </Menu>
    </AppBar>
  );
};

export default Header;
