import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, CardActions, Typography, Grid,
  Button, Chip, CircularProgress, Alert
} from '@mui/material';
import { LocalOffer as OfferIcon, ArrowForward as ArrowIcon } from '@mui/icons-material';
import { promotionService } from '../../services/promotions';
import PageTitle from '../../components/common/PageTitle';
import { format } from 'date-fns';

const PromotionsList = () => {
  const navigate = useNavigate();
  const [activePromotions, setActivePromotions] = useState([]);
  const [upcomingPromotions, setUpcomingPromotions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        setLoading(true);
        const [active, upcoming] = await Promise.all([
          promotionService.getActivePromotions(),
          promotionService.getUpcomingPromotions()
        ]);
        setActivePromotions(active);
        setUpcomingPromotions(upcoming);
      } catch (err) {
        console.error('Failed to load promotions', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  }

  const renderPromotionCard = (promotion, isUpcoming = false) => (
    <Grid item xs={12} sm={6} md={4} key={promotion.id}>
      <Card>
        {promotion.banner?.image_url && (
          <Box
            component="img"
            src={promotion.banner.image_url}
            alt={promotion.title}
            sx={{ width: '100%', height: 160, objectFit: 'cover' }}
          />
        )}
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="h6">{promotion.title}</Typography>
            <Chip
              size="small"
              label={isUpcoming ? 'Upcoming' : 'Active'}
              color={isUpcoming ? 'info' : 'success'}
            />
          </Box>
          {promotion.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {promotion.description}
            </Typography>
          )}
          <Typography variant="caption" color="text.secondary" display="block">
            {isUpcoming ? 'Starts' : 'Ends'}: {format(new Date(isUpcoming ? promotion.start_date : promotion.end_date), 'MMM dd, yyyy')}
          </Typography>
        </CardContent>
        <CardActions>
          <Button
            size="small"
            endIcon={<ArrowIcon />}
            onClick={() => navigate(`/promotions/create-offer/${promotion.id}`)}
          >
            Create Offer
          </Button>
          <Button
            size="small"
            onClick={() => navigate(`/promotions/my-offers?promotionId=${promotion.id}`)}
          >
            My Offers
          </Button>
        </CardActions>
      </Card>
    </Grid>
  );

  return (
    <Box>
      <PageTitle title="Promotions & Offers" subtitle="Join active promotions by offering discounts on your products" />

      {activePromotions.length === 0 && upcomingPromotions.length === 0 ? (
        <Card sx={{ mt: 3 }}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <OfferIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No Active Promotions
            </Typography>
            <Typography variant="body2" color="text.secondary">
              There are no promotions available right now. Check back later.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <>
          {activePromotions.length > 0 && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h5" sx={{ mb: 2 }}>Active Promotions</Typography>
              <Grid container spacing={3}>
                {activePromotions.map(p => renderPromotionCard(p, false))}
              </Grid>
            </Box>
          )}

          {upcomingPromotions.length > 0 && (
            <Box>
              <Typography variant="h5" sx={{ mb: 2 }}>Upcoming Promotions</Typography>
              <Grid container spacing={3}>
                {upcomingPromotions.map(p => renderPromotionCard(p, true))}
              </Grid>
            </Box>
          )}
        </>
      )}
    </Box>
  );
};

export default PromotionsList;
