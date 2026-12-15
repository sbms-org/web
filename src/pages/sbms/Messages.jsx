import { useSearchParams } from 'react-router-dom';
import { Box, Tab, Tabs } from '@mui/material';
import {
  ChatBubbleOutline as ChatIcon,
  SupportAgent as SupportIcon,
} from '@mui/icons-material';
import PageTitle from '../../components/common/PageTitle';
import MessagesChat from './MessagesChat';
import SupportInbox from './SupportInbox';

/**
 * Messages hub.
 *
 * Booking conversations and support tickets remain separate systems; this
 * page only gives them a shared entry point. Clients and providers see both
 * tabs, support staff see both, and administrators get the same support inbox
 * in the admin console.
 */
const Messages = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'support' ? 'support' : 'chats';

  const changeTab = (_event, value) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', value);
    setSearchParams(next);
  };

  return (
    <Box>
      <PageTitle
        title="Messages"
        subtitle="Booking conversations and support tickets in one place."
      />
      <Tabs
        value={tab}
        onChange={changeTab}
        sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab value="chats" icon={<ChatIcon />} iconPosition="start" label="Booking chats" />
        <Tab value="support" icon={<SupportIcon />} iconPosition="start" label="Support" />
      </Tabs>

      {tab === 'chats' ? <MessagesChat embedded /> : <SupportInbox embedded />}
    </Box>
  );
};

export default Messages;
