import React, { useState } from 'react';
import { Box, Tabs, Tab, Paper } from '@mui/material';
import PageTitle from '../../components/common/PageTitle';
import StoreProfile from '../../components/settings/StoreProfile';
import PaymentInfo from '../../components/settings/PaymentInfo';
import NotificationPreferences from '../../components/settings/NotificationPreferences';

const Settings = () => {
  const [activeTab, setActiveTab] = useState(0);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  return (
    <Box>
      <PageTitle title="Settings" subtitle="Manage your store settings and preferences" />
      
      <Paper sx={{ display: 'flex', minHeight: '600px' }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          orientation="vertical"
          sx={{
            borderRight: 1,
            borderColor: 'divider',
            minWidth: 200,
            pt: 2
          }}
        >
          <Tab label="Store Profile" sx={{ alignItems: 'flex-start', textAlign: 'left', px: 3 }} />
          <Tab label="Payment Info" sx={{ alignItems: 'flex-start', textAlign: 'left', px: 3 }} />
          <Tab label="Notifications" sx={{ alignItems: 'flex-start', textAlign: 'left', px: 3 }} />
        </Tabs>
        
        <Box sx={{ flexGrow: 1, p: 3 }}>
          {activeTab === 0 && <StoreProfile />}
          {activeTab === 1 && <PaymentInfo />}
          {activeTab === 2 && <NotificationPreferences />}
        </Box>
      </Paper>
    </Box>
  );
};

export default Settings;
