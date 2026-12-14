import {
  Badge,
  Box,
  Divider,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AddCircleOutline as CreateIcon,
  Assessment as ReportsIcon,
  Badge as VerificationIcon,
  CalendarMonth as BookingsIcon,
  ChatBubbleOutline as MessagesIcon,
  Dashboard as DashboardIcon,
  Explore as ExploreIcon,
  HelpOutline as SupportIcon,
  Notifications as NotificationsIcon,
  People as PeopleIcon,
  PrivacyTip as ConsentIcon,
  Settings as SettingsIcon,
  Storefront as ProviderIcon,
  WorkOutline as PostsIcon,
} from '@mui/icons-material';
import { toggleSidebar } from '../../store/uiSlice';
import { ROLE_LABELS } from '../../utils/constants';

const drawerWidth = 260;

const CLIENT_MENU = [
  { text: 'Explore', icon: <ExploreIcon />, path: '/' },
  { text: 'My bookings', icon: <BookingsIcon />, path: '/bookings' },
  { text: 'Messages', icon: <MessagesIcon />, path: '/messages' },
  { text: 'Consent requests', icon: <ConsentIcon />, path: '/consents' },
  { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', badgeKey: 'unreadCount' },
  { text: 'Support', icon: <SupportIcon />, path: '/support' },
  { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
];

const PROVIDER_MENU = [
  { text: 'Provider home', icon: <DashboardIcon />, path: '/provider' },
  { text: 'Bookings', icon: <BookingsIcon />, path: '/provider/bookings' },
  { text: 'Messages', icon: <MessagesIcon />, path: '/messages' },
  { text: 'Services', icon: <ProviderIcon />, path: '/provider/services' },
  { text: 'Portfolio', icon: <PostsIcon />, path: '/provider/posts' },
  { text: 'Verification', icon: <VerificationIcon />, path: '/provider/verification' },
  { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', badgeKey: 'unreadCount' },
  { text: 'Support', icon: <SupportIcon />, path: '/support' },
  { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
];

const SUPPORT_MENU = [
  { text: 'Support inbox', icon: <SupportIcon />, path: '/support' },
  { text: 'Messages', icon: <MessagesIcon />, path: '/messages' },
  { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', badgeKey: 'unreadCount' },
  { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
];

const ADMIN_MENU = [
  { text: 'Overview', icon: <DashboardIcon />, path: '/admin' },
  { text: 'Verifications', icon: <VerificationIcon />, path: '/admin/verifications' },
  { text: 'Users', icon: <PeopleIcon />, path: '/admin/users' },
  { text: 'Categories', icon: <CreateIcon />, path: '/admin/categories' },
  { text: 'Reports', icon: <ReportsIcon />, path: '/admin/reports' },
  { text: 'Messages', icon: <MessagesIcon />, path: '/messages' },
  { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
];

function menuFor(role) {
  switch (role) {
    case 'provider':
      return PROVIDER_MENU;
    case 'support_agent':
      return SUPPORT_MENU;
    case 'administrator':
      return ADMIN_MENU;
    default:
      return CLIENT_MENU;
  }
}

const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const theme = useTheme();
  const sidebarOpen = useSelector((state) => state.ui.sidebarOpen);
  const darkMode = useSelector((state) => state.ui.darkMode);
  const activeRole = useSelector((state) => state.auth.activeRole);
  const unreadCount = useSelector((state) => state.notifications?.unreadCount || 0);

  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const drawerVariant = isMobile ? 'temporary' : 'permanent';
  const items = menuFor(activeRole);

  const width = isMobile ? drawerWidth : sidebarOpen ? drawerWidth : 70;

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    if (path === '/provider') return location.pathname === '/provider';
    if (path === '/admin') return location.pathname === '/admin';
    return location.pathname.startsWith(path);
  };

  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) dispatch(toggleSidebar());
  };

  return (
    <Drawer
      variant={drawerVariant}
      open={isMobile ? sidebarOpen : true}
      onClose={() => dispatch(toggleSidebar())}
      sx={{
        width,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width,
          boxSizing: 'border-box',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          overflowX: 'hidden',
          whiteSpace: 'nowrap',
        },
      }}
    >
      <Box
        sx={{
          px: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: { xs: 56, sm: 64 },
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        {(sidebarOpen || isMobile) ? (
          <Box
            component="img"
            src={darkMode ? '/dark.svg' : '/light.svg'}
            alt="ServiceBook"
            sx={{ height: 32, width: '100%', objectFit: 'contain' }}
          />
        ) : (
          <Box
            component="img"
            src="/icon.png"
            alt="ServiceBook"
            sx={{ height: 32, width: 32, objectFit: 'contain' }}
          />
        )}
      </Box>

      {(sidebarOpen || isMobile) && activeRole && (
        <Typography variant="caption" sx={{ px: 2.5, pt: 1.5, color: 'text.secondary' }}>
          {ROLE_LABELS[activeRole] || activeRole}
        </Typography>
      )}

      <Divider sx={{ mt: 1 }} />

      <List sx={{ pt: 1, px: 1 }}>
        {items.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={isActive(item.path)}
              onClick={() => handleNavigation(item.path)}
              aria-current={isActive(item.path) ? 'page' : undefined}
              sx={{
                minHeight: 40,
                justifyContent: (sidebarOpen || isMobile) ? 'initial' : 'center',
                px: 2.5,
                borderRadius: 1,
                '&.Mui-selected': {
                  backgroundColor: 'primary.main',
                  color: 'primary.contrastText',
                  '&:hover': { backgroundColor: 'primary.dark' },
                  '& .MuiListItemIcon-root': { color: 'primary.contrastText' },
                },
                '&:hover': { backgroundColor: 'action.hover' },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  mr: (sidebarOpen || isMobile) ? 2 : 'auto',
                  justifyContent: 'center',
                  color: isActive(item.path) ? 'inherit' : 'text.secondary',
                }}
              >
                {item.badgeKey ? (
                  <Badge badgeContent={unreadCount} color="error" overlap="circular">
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              {(sidebarOpen || isMobile) && (
                <ListItemText
                  primary={item.text}
                  slotProps={{
                    primary: {
                      fontSize: '0.8125rem',
                      fontWeight: isActive(item.path) ? 600 : 500,
                    },
                  }}
                />
              )}
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Drawer>
  );
};

export default Sidebar;
