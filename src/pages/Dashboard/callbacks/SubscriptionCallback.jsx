import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Box, Typography, CircularProgress, Alert, Button, Card, CardContent, Container } from '@mui/material';
import { CheckCircle, Error as ErrorIcon, Refresh as RefreshIcon, CalendarMonth, AccountBalanceWallet } from '@mui/icons-material';
import toast from 'react-hot-toast';
import { supabase } from '../../../services/supabase';
import { verifyPayment, getPaymentStatusFromUrl } from '../../../services/chapa';

const SubscriptionCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('');
  const [details, setDetails] = useState(null);
  const [isVerifying, setIsVerifying] = useState(true);

  useEffect(() => {
    const handlePaymentCallback = async () => {
      try {
        const paymentInfo = getPaymentStatusFromUrl(searchParams);
        const { txRef, status: paymentStatus, isSuccess, refId } = paymentInfo;

        if (!txRef) {
          setStatus('error');
          setMessage('No transaction reference found. If you completed payment, please contact support.');
          setIsVerifying(false);
          return;
        }

        if (isSuccess || paymentStatus === 'success') {
          setStatus('processing');
          setMessage('Verifying your subscription payment with Chapa...');
          setIsVerifying(true);

          let verified = false;
          let verifyResponse = null;

          try {
            verifyResponse = await verifyPayment(txRef);
            verified = verifyResponse?.status === 'success' || verifyResponse?.data?.status === 'success';
          } catch (verifyError) {
            console.log('Verification API call failed:', verifyError.message);
          }

          if (verified) {
            const { data: subData, error: subError } = await supabase
              .from('pharmacy_subscriptions')
              .select('*, pharmacy:sellers(pharmacy_name)')
              .eq('tx_ref', txRef)
              .single();

            if (subError || !subData) {
              setStatus('error');
              setMessage('Payment verified but subscription record not found. Please contact support with transaction: ' + txRef);
              setIsVerifying(false);
              return;
            }

            // Use pre-populated dates from subscription creation, or calculate if not set
            const startDate = subData.subscription_start_date 
              ? new Date(subData.subscription_start_date) 
              : new Date();
            
            const endDate = subData.subscription_end_date
              ? new Date(subData.subscription_end_date)
              : (subData.subscription_type === 'yearly'
                  ? (() => { const d = new Date(startDate); d.setMonth(d.getMonth() + 12); return d; })()
                  : (() => { const d = new Date(startDate); d.setMonth(d.getMonth() + 1); return d; })()
                );

            const { error: updateError } = await supabase
              .from('pharmacy_subscriptions')
              .update({
                status: 'active',
                subscription_start_date: startDate.toISOString(),
                subscription_end_date: endDate.toISOString(),
                ref_id: refId || verifyResponse?.data?.reference || null,
                payment_verified_at: new Date().toISOString(),
              })
              .eq('id', subData.id);

            if (updateError) {
              console.error('Failed to update subscription status:', updateError);
              setStatus('error');
              setMessage('Payment received but activation failed. Please contact support.');
              setIsVerifying(false);
              return;
            }

            setDetails({
              pharmacyName: subData.pharmacy?.pharmacy_name || 'Your Pharmacy',
              planType: subData.subscription_type === 'yearly' ? 'Yearly' : 'Monthly',
              endDate: endDate.toISOString(),
              amount: subData.amount,
            });
            setStatus('success');
            setMessage('Subscription activated! Your pharmacy is now visible to customers.');
            toast.success('Subscription activated successfully!');
          } else {
            setStatus('warning');
            setMessage('Payment may have completed but verification is pending. Please refresh or contact support if amount was deducted.');
          }
        } else if (paymentStatus === 'failed' || paymentStatus === 'cancelled') {
          setStatus('cancelled');
          setMessage('Payment was cancelled. No charges were made to your account.');
        } else {
          setStatus('pending');
          setMessage('Payment status is unclear. Please check your Chapa account or contact support.');
        }
      } catch (error) {
        console.error('Callback error:', error);
        setStatus('error');
        setMessage('An error occurred while processing your payment. Please try again or contact support.');
      } finally {
        setIsVerifying(false);
      }
    };

    handlePaymentCallback();
  }, [searchParams]);

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          p: 3
        }}
      >
        {status === 'processing' && isVerifying && (
          <>
            <CircularProgress size={60} />
            <Typography variant="h5" sx={{ mt: 3, fontWeight: 'bold' }}>
              Processing Subscription Payment
            </Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mt: 1, textAlign: 'center' }}>
              {message || 'Please wait while we verify your payment with Chapa...'}
            </Typography>
            <Alert severity="info" sx={{ mt: 3, maxWidth: 400 }}>
              Keep this page open. You'll be redirected automatically after verification.
            </Alert>
          </>
        )}

        {status === 'success' && (
          <>
            <Box sx={{ 
              bgcolor: 'success.light', 
              borderRadius: '50%', 
              p: 2, 
              mb: 2 
            }}>
              <CheckCircle sx={{ fontSize: 60, color: 'success.main' }} />
            </Box>
            <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'success.main', textAlign: 'center' }}>
              Payment Successful!
            </Typography>
            <Typography variant="h6" sx={{ mt: 1, fontWeight: 'medium', color: 'primary.main' }}>
              <CalendarMonth sx={{ verticalAlign: 'middle', mr: 0.5 }} />
              Subscription Activated!
            </Typography>
            <Typography variant="body1" sx={{ mt: 2, textAlign: 'center', maxWidth: 400, color: 'text.secondary' }}>
              {message}
            </Typography>
            
            {details && (
              <Card sx={{ mt: 3, maxWidth: 400, width: '100%' }}>
                <CardContent>
                  <Typography variant="subtitle2" color="text.secondary">
                    Subscription Details
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                    {details.planType} Plan
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {details.pharmacyName}
                  </Typography>
                  <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Amount Paid</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {details.amount} ETB
                      </Typography>
                    </Box>
                    <Box>
                      <Typography variant="caption" color="text.secondary">Billing</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>
                        {details.planType}
                      </Typography>
                    </Box>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Active until: {new Date(details.endDate).toLocaleDateString('en-US', { 
                      year: 'numeric', month: 'long', day: 'numeric' 
                    })}
                  </Typography>
                </CardContent>
              </Card>
            )}

            <Alert severity="success" sx={{ mt: 3, maxWidth: 400 }}>
              Your pharmacy is now visible to customers on the ServiceBook mobile app!
            </Alert>

            <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                variant="contained"
                color="primary"
                size="large"
                onClick={() => navigate('/subscription')}
              >
                View Subscription
              </Button>
              <Button
                variant="outlined"
                size="large"
                onClick={() => navigate('/')}
              >
                Go to Dashboard
              </Button>
            </Box>
          </>
        )}

        {status === 'cancelled' && (
          <>
            <Box sx={{ 
              bgcolor: 'error.light', 
              borderRadius: '50%', 
              p: 2, 
              mb: 2 
            }}>
              <AccountBalanceWallet sx={{ fontSize: 60, color: 'error.main' }} />
            </Box>
            <Typography variant="h5" sx={{ mt: 3, fontWeight: 'bold', color: 'text.secondary' }}>
              Payment Cancelled
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, textAlign: 'center', maxWidth: 400, color: 'text.secondary' }}>
              {message}
            </Typography>
            <Alert severity="info" sx={{ mt: 3, maxWidth: 400 }}>
              No payment was made. Your subscription remains inactive.
            </Alert>
            <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
              <Button
                variant="contained"
                startIcon={<RefreshIcon />}
                onClick={() => navigate('/subscription/new')}
              >
                Try Again
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/')}
              >
                Go to Dashboard
              </Button>
            </Box>
          </>
        )}

        {status === 'pending' && (
          <>
            <CircularProgress size={60} color="warning" />
            <Typography variant="h5" sx={{ mt: 3, fontWeight: 'bold', color: 'warning.main' }}>
              Payment Pending
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, textAlign: 'center', maxWidth: 400 }}>
              {message}
            </Typography>
            <Alert severity="warning" sx={{ mt: 3, maxWidth: 400 }}>
              If you completed payment, please wait a moment and refresh this page.
            </Alert>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => window.location.reload()}
              sx={{ mt: 3 }}
            >
              Refresh Page
            </Button>
          </>
        )}

        {status === 'warning' && (
          <>
            <CircularProgress size={60} color="warning" />
            <Typography variant="h5" sx={{ mt: 3, fontWeight: 'bold', color: 'warning.main' }}>
              Verification Pending
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, textAlign: 'center', maxWidth: 400 }}>
              {message}
            </Typography>
            <Alert severity="warning" sx={{ mt: 3, maxWidth: 400 }}>
              Your payment may have gone through. Please check your Chapa account or contact support.
            </Alert>
            <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
              <Button
                variant="contained"
                onClick={() => window.location.reload()}
              >
                Refresh
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/')}
              >
                Go to Dashboard
              </Button>
            </Box>
          </>
        )}

        {status === 'error' && (
          <>
            <ErrorIcon sx={{ fontSize: 80, color: 'error.main' }} />
            <Typography variant="h5" sx={{ mt: 3, fontWeight: 'bold', color: 'error.main' }}>
              Payment Error
            </Typography>
            <Typography variant="body1" sx={{ mt: 1, textAlign: 'center', maxWidth: 400 }}>
              {message}
            </Typography>
            <Alert severity="error" sx={{ mt: 3, maxWidth: 400 }}>
              If you believe payment was made, please contact support with your transaction details.
            </Alert>
            <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
              <Button
                variant="contained"
                startIcon={<RefreshIcon />}
                onClick={() => navigate('/subscription/new')}
              >
                Try Again
              </Button>
              <Button
                variant="outlined"
                onClick={() => navigate('/subscription')}
              >
                View Subscription
              </Button>
            </Box>
          </>
        )}
      </Box>
    </Container>
  );
};

export default SubscriptionCallback;
