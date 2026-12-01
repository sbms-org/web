import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Box,
  Typography,
  Divider,
  useMediaQuery,
  useTheme
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';

// Icons - Using named imports for better tree-shaking
import {
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  LocalPharmacy as LocalPharmacyIcon,
  ReceiptLong as OrdersIcon,
  Payment as PaymentIcon,
  Assessment as AssessmentIcon,
  Settings as SettingsIcon,
  Star as StarIcon,
  LocalOffer as OfferIcon,
  People as PeopleIcon,
  Notifications as NotificationsIcon
} from '@mui/icons-material';

import { toggleSidebar } from '../../store/uiSlice';

const drawerWidth = 260;

/**
 * Navigation Menu Items Configuration
 * 
 * Defines the sidebar navigation structure with icons and paths.
 * Supports nested menu items for better organization.
 */
const menuItems = [
  { text: 'Dashboard', icon: <DashboardIcon />, path: '/' },
  { text: 'Notifications', icon: <NotificationsIcon />, path: '/notifications', badgeKey: 'unreadCount' },
  { text: 'Products', icon: <InventoryIcon />, path: '/products' },
  { text: 'Orders', icon: <OrdersIcon />, path: '/orders' },
  { text: 'Payments', icon: <PaymentIcon />, path: '/payments' },
  { text: 'Reports', icon: <AssessmentIcon />, path: '/reports' },
  { text: 'Settings', icon: <SettingsIcon />, path: '/settings' },
  { text: 'My Featured Products', icon: <StarIcon />, path: '/featured-products' },
  { text: 'My Subscription', icon: <LocalPharmacyIcon />, path: '/subscription' },
  { text: 'Promotions & Offers', icon: <OfferIcon />, path: '/promotions' }
];

const adminMenuItems = [
  { text: 'Users', icon: <PeopleIcon />, path: '/users' },
];

/**
 * Sidebar Component
 * 
 * Main navigation sidebar for the admin dashboard.
 * 
 * Features:
 * - Responsive design (mobile, tablet, desktop)
 * - Active route highlighting
 * - Smooth transitions
 * - Auto-close on mobile after navigation
 * - Collapsible on desktop/tablet
 * 
 * Responsive Behavior:
 * - Mobile (< 600px): Temporary drawer, full width, auto-close on navigation
 * - Tablet (600-959px): Permanent drawer, collapsible
 * - Desktop (>= 960px): Permanent drawer, collapsible
 */
const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const theme = useTheme();
  const sidebarOpen = useSelector(state => state.ui.sidebarOpen);
  const darkMode = useSelector(state => state.ui.darkMode);
  const user = useSelector(state => state.auth.user);
  const notifUnreadCount = useSelector(state => state.notifications?.unreadCount || 0);

  // Responsive breakpoints
  const isMobile = useMediaQuery(theme.breakpoints.down('sm')); // < 600px
  const isTablet = useMediaQuery(theme.breakpoints.between('sm', 'md')); // 600-959px
  const isDesktop = useMediaQuery(theme.breakpoints.up('md')); // >= 960px

  // Determine drawer variant based on screen size
  const drawerVariant = isMobile ? 'temporary' : 'permanent';

  // Auto-close sidebar on mobile after navigation
  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      dispatch(toggleSidebar());
    }
  };

  // Check if a route is active
  const isActive = (path) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  // Calculate drawer width based on screen size and open state
  const getDrawerWidth = () => {
    if (isMobile) return drawerWidth; // Mobile always full width when open
    return sidebarOpen ? drawerWidth : 70; // Desktop/Tablet: collapsed = 70px
  };

  return (
    <Drawer
      variant={drawerVariant}
      open={isMobile ? sidebarOpen : true}
      onClose={() => dispatch(toggleSidebar())}
      sx={{
        width: getDrawerWidth(),
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: getDrawerWidth(),
          boxSizing: 'border-box',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen,
          }),
          overflowX: 'hidden',
          whiteSpace: 'nowrap'
        }
      }}
    >
      {/* Logo/Brand Section */}
      <Box sx={{ px: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', height: { xs: 56, sm: 64 }, borderBottom: 1, borderColor: 'divider' }}>
        {(sidebarOpen || isMobile) ? (
          <Box component="img" src={darkMode ? "/dark.svg" : "/light.svg"} alt="ServiceBook Logo" sx={{ height: 32, width: '100%', objectFit: 'contain' }} />
        ) : (
          <Box component="img" src="/icon.png" alt="ServiceBook Logo" sx={{ height: 32, width: 32, objectFit: 'contain' }} />
        )}
      </Box>

      <Divider />

      {/* Navigation Menu */}
      <List sx={{ pt: 1, px: 1 }}>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton
              selected={isActive(item.path)}
              onClick={() => handleNavigation(item.path)}
              aria-label={`Navigate to ${item.text}`}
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
                  '& .MuiListItemIcon-root': { color: 'primary.contrastText' }
                },
                '&:hover': { backgroundColor: 'action.hover' }
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  mr: (sidebarOpen || isMobile) ? 2 : 'auto',
                  justifyContent: 'center',
                  color: isActive(item.path) ? 'inherit' : 'text.secondary'
                }}
              >
                {item.badgeKey ? (
                  <Badge badgeContent={notifUnreadCount} color="error" overlap="circular" sx={{ '& .MuiBadge-badge': { fontSize: 10, height: 16, minWidth: 16 } }}>
                    {item.icon}
                  </Badge>
                ) : item.icon}
              </ListItemIcon>
              {(sidebarOpen || isMobile) && (
                <ListItemText
                  primary={item.text}
                  slotProps={{ primary: { fontSize: '0.8125rem', fontWeight: isActive(item.path) ? 600 : 500 } }}
                />
              )}
            </ListItemButton>
          </ListItem>
        ))}
        {user?.role === 'admin' && (
          <>
            <Divider sx={{ my: 1 }} />
            {adminMenuItems.map((item) => (
              <ListItem key={item.text} disablePadding>
                <ListItemButton
                  selected={isActive(item.path)}
                  onClick={() => handleNavigation(item.path)}
                  aria-label={`Navigate to ${item.text}`}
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
                      '& .MuiListItemIcon-root': { color: 'primary.contrastText' }
                    },
                    '&:hover': { backgroundColor: 'action.hover' }
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 0,
                      mr: (sidebarOpen || isMobile) ? 2 : 'auto',
                      justifyContent: 'center',
                      color: isActive(item.path) ? 'inherit' : 'text.secondary'
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>
                  {(sidebarOpen || isMobile) && (
                    <ListItemText
                      primary={item.text}
                      slotProps={{ primary: { fontSize: '0.8125rem', fontWeight: isActive(item.path) ? 600 : 500 } }}
                    />
                  )}
                </ListItemButton>
              </ListItem>
            ))}
          </>
        )}
      </List>

      {/* Footer Section */}
      {(sidebarOpen || isMobile) && (
        <Box
          sx={{
            mt: 'auto',
            p: 2,
            borderTop: 1,
            borderColor: 'divider'
          }}
        >
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', textAlign: 'center' }}
          >
            ServiceBook Portal v1.1.0
          </Typography>
        </Box>
      )}
    </Drawer>
  );
};

export default Sidebar;
