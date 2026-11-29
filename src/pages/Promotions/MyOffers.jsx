import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper,
  Button, Chip, IconButton, Tooltip, CircularProgress,
  Switch, Alert
} from '@mui/material';
import { Add as AddIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { offerService } from '../../services/offers';
import { showToast } from '../../utils/toast';
import PageTitle from '../../components/common/PageTitle';
import ConfirmationModal from '../../components/common/ConfirmationModal';
import { useSelector } from 'react-redux';

const MyOffers = () => {
  const navigate = useNavigate();
  const user = useSelector(state => state.auth.user);
  const pharmacyId = user?.pharmacy_id;
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    if (pharmacyId) fetchOffers();
  }, [pharmacyId]);

  const fetchOffers = async () => {
    try {
      setLoading(true);
      const data = await offerService.getMyOffers(pharmacyId);
      setOffers(data);
    } catch (err) {
      showToast.error('Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (offer) => {
    try {
      await offerService.toggleOfferActive(offer.id, !offer.is_active);
      showToast.success(offer.is_active ? 'Offer deactivated' : 'Offer activated');
      fetchOffers();
    } catch (err) {
      showToast.error('Failed to update offer');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await offerService.deleteOffer(deleteTarget.id);
      showToast.success('Offer deleted');
      setConfirmOpen(false);
      setDeleteTarget(null);
      fetchOffers();
    } catch (err) {
      showToast.error('Failed to delete');
    }
  };

  if (loading) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress /></Box>;
  }

  return (
    <Box>
      <PageTitle title="My Offers" subtitle="Manage your promotion offers and discounts" />

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 3 }}>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate('/promotions')}>
          Join a Promotion
        </Button>
      </Box>

      {offers.length === 0 ? (
        <Card>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <Typography variant="h6" color="text.secondary" gutterBottom>No Offers Yet</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Join an active promotion to create your first offer
            </Typography>
            <Button variant="contained" onClick={() => navigate('/promotions')}>
              View Active Promotions
            </Button>
          </CardContent>
        </Card>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Promotion</TableCell>
                <TableCell>Product</TableCell>
                <TableCell>Original Price</TableCell>
                <TableCell>Offer Price</TableCell>
                <TableCell>Discount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Active</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {offers.map(offer => (
                <TableRow key={offer.id}>
                  <TableCell>{offer.promotion?.title || 'N/A'}</TableCell>
                  <TableCell>{offer.product?.name || 'N/A'}</TableCell>
                  <TableCell sx={{ textDecoration: 'line-through', color: 'text.secondary' }}>
                    Br {parseFloat(offer.original_price).toFixed(2)}
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, color: 'error.main' }}>
                    Br {parseFloat(offer.offer_price).toFixed(2)}
                  </TableCell>
                  <TableCell>
                    {offer.discount_type === 'percentage'
                      ? `${offer.discount_value}% OFF`
                      : `Br ${parseFloat(offer.discount_value).toFixed(2)} OFF`}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={offer.promotion?.status || 'N/A'}
                      color={offer.promotion?.status === 'active' ? 'success' : 'default'}
                    />
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={offer.is_active}
                      onChange={() => handleToggleActive(offer)}
                      size="small"
                      disabled={offer.promotion?.status !== 'active'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Delete">
                      <IconButton size="small" color="error" onClick={() => { setDeleteTarget(offer); setConfirmOpen(true); }}>
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <ConfirmationModal
        open={confirmOpen}
        title="Delete Offer"
        message="Are you sure you want to delete this offer?"
        onConfirm={handleDelete}
        onCancel={() => { setConfirmOpen(false); setDeleteTarget(null); }}
        confirmText="Delete"
        severity="error"
      />
    </Box>
  );
};

export default MyOffers;
