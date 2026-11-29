import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useForm, Controller } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useDropzone } from 'react-dropzone';
import toast from 'react-hot-toast';
import {
  Box,
  Card,
  TextField,
  Button,
  Typography,
  Stepper,
  Step,
  StepLabel,
  Alert,
  Grid,
  LinearProgress,
  Avatar,
  IconButton,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import {
  CloudUpload as CloudUploadIcon,
  Delete as DeleteIcon,
  CheckCircle as CheckCircleIcon,
} from '@mui/icons-material';
import * as yup from 'yup';
import { cloudinaryService } from '../../services/cloudinary';
import { pharmacyRegistrationService } from '../../services/pharmacyRegistration';

const steps = ['Pharmacy Info', 'Documents & Logo', 'Bank Details', 'Review & Submit'];

const step1Schema = yup.object({
  storeName: yup.string().required('Pharmacy name is required').min(2, 'Name must be at least 2 characters'),
  description: yup.string(),
  businessAddress: yup.string().required('Business address is required'),
  businessPhone: yup.string().required('Phone number is required').min(7, 'Invalid phone number'),
  businessEmail: yup.string().email('Invalid email').required('Business email is required'),
  pharmacistName: yup.string().required('Pharmacist name is required'),
  pharmacistLicenseNumber: yup.string().required('License number is required'),
});

const step3Schema = yup.object({
  bankName: yup.string().required('Bank name is required'),
  bankAccountName: yup.string().required('Account name is required'),
  bankAccountNumber: yup.string().required('Account number is required').min(5, 'Invalid account number'),
});

const PharmacyRegistration = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user } = useSelector((state) => state.auth);
  const [activeStep, setActiveStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);

  // File state
  const [businessLicense, setBusinessLicense] = useState(null);
  const [pharmacistLicense, setPharmacistLicense] = useState(null);
  const [storeLogo, setStoreLogo] = useState(null);

  // Uploaded URLs
  const [businessLicenseUrl, setBusinessLicenseUrl] = useState(null);
  const [pharmacistLicenseUrl, setPharmacistLicenseUrl] = useState(null);
  const [storeLogoUrl, setStoreLogoUrl] = useState(null);

  // Uploading flags
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // Redirect if not authenticated
  if (!user) {
    navigate('/auth/login', { replace: true });
    return null;
  }

  const {
    control,
    handleSubmit,
    trigger,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: (data, context, options) => {
      if (activeStep === 0) return yupResolver(step1Schema)(data, context, options);
      if (activeStep === 2) return yupResolver(step3Schema)(data, context, options);
      return { values: data, errors: {} };
    },
    defaultValues: {
      storeName: '',
      description: '',
      businessAddress: '',
      businessPhone: '',
      businessEmail: '',
      pharmacistName: '',
      pharmacistLicenseNumber: '',
      bankName: '',
      bankAccountName: '',
      bankAccountNumber: '',
    },
  });

  // Dropzone handlers
  const onDropLicense = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) setBusinessLicense(acceptedFiles[0]);
  }, []);
  const onDropPharmacistLicense = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) setPharmacistLicense(acceptedFiles[0]);
  }, []);
  const onDropLogo = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) setStoreLogo(acceptedFiles[0]);
  }, []);

  const licenseDropzone = useDropzone({
    onDrop: onDropLicense,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'], 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  const pharmacistLicenseDropzone = useDropzone({
    onDrop: onDropPharmacistLicense,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'], 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
  });

  const logoDropzone = useDropzone({
    onDrop: onDropLogo,
    accept: { 'image/*': ['.png', '.jpg', '.jpeg', '.webp'] },
    maxFiles: 1,
    maxSize: 2 * 1024 * 1024,
  });

  const handleNext = async () => {
    if (activeStep === 0) {
      const isValid = await trigger();
      if (!isValid) return;
    }
    if (activeStep === 2) {
      const isValid = await trigger();
      if (!isValid) return;
    }
    if (activeStep === 1) {
      if (!businessLicense) {
        toast.error('Business license is required');
        return;
      }
      if (!pharmacistLicense) {
        toast.error('Pharmacist license is required');
        return;
      }
      // Upload files before proceeding
      setUploadingDocs(true);
      try {
        setUploadProgress('Uploading business license...');
        const blUrl = await cloudinaryService.uploadFile(businessLicense);
        setBusinessLicenseUrl(blUrl);

        setUploadProgress('Uploading pharmacist license...');
        const plUrl = await cloudinaryService.uploadFile(pharmacistLicense);
        setPharmacistLicenseUrl(plUrl);

        if (storeLogo) {
          setUploadProgress('Uploading store logo...');
          const logoUrl = await cloudinaryService.uploadFile(storeLogo);
          setStoreLogoUrl(logoUrl);
        }

        toast.success('Documents uploaded successfully');
      } catch (err) {
        toast.error('Failed to upload documents: ' + (err.message || 'Unknown error'));
        setUploadingDocs(false);
        setUploadProgress(null);
        return;
      }
      setUploadingDocs(false);
      setUploadProgress(null);
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => setActiveStep((prev) => prev - 1);

  const handleSubmitForm = async () => {
    const values = getValues();
    if (!businessLicenseUrl || !pharmacistLicenseUrl) {
      toast.error('Please upload required documents first');
      return;
    }

    setSubmitting(true);
    try {
      await pharmacyRegistrationService.registerPharmacy(user.id, {
        storeName: values.storeName,
        description: values.description,
        businessAddress: values.businessAddress,
        businessPhone: values.businessPhone,
        businessEmail: values.businessEmail,
        businessRegistration: '',
        pharmacistName: values.pharmacistName,
        pharmacistLicenseNumber: values.pharmacistLicenseNumber,
        businessLicenseUrl,
        verificationDocUrl: pharmacistLicenseUrl,
        storeLogoUrl,
        bankName: values.bankName,
        bankAccountName: values.bankAccountName,
        bankAccountNumber: values.bankAccountNumber,
      });

      toast.success('Pharmacy registered successfully! Awaiting admin approval.');
      navigate('/auth/pending-approval', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderDropzone = (dz, label, required, file, onRemove) => (
    <Box
      {...dz.getRootProps()}
      sx={{
        border: '2px dashed',
        borderColor: file ? 'success.main' : 'grey.300',
        borderRadius: 1.5,
        p: 1.5,
        textAlign: 'center',
        cursor: 'pointer',
        bgcolor: file ? 'success.50' : 'grey.50',
        '&:hover': { borderColor: 'primary.main', bgcolor: 'primary.50' },
        transition: 'all 0.2s',
        position: 'relative',
      }}
    >
      <input {...dz.getInputProps()} />
      {file ? (
        <Box>
          <CheckCircleIcon color="success" sx={{ fontSize: 24, mb: 0.25 }} />
          <Typography variant="caption" sx={{ wordBreak: 'break-all' }}>
            {file.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {(file.size / 1024).toFixed(1)} KB
          </Typography>
          {onRemove && (
            <IconButton
              size="small"
              color="error"
              onClick={(e) => { e.stopPropagation(); onRemove(); }}
              sx={{ position: 'absolute', top: 2, right: 2 }}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          )}
        </Box>
      ) : (
        <Box>
          <CloudUploadIcon sx={{ fontSize: 24, color: 'primary.main', mb: 0.25 }} />
          <Typography variant="caption" color="text.secondary">
            Tap to browse
          </Typography>
          <Typography variant="caption" color="text.disabled">
            {label} {required ? '(Required)' : '(Optional)'}
          </Typography>
        </Box>
      )}
    </Box>
  );

  const renderStepContent = (step) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
              Pharmacy Information
            </Typography>
            <Grid container spacing={1.5}>
              <Grid item xs={12}>
                <Controller
                  name="storeName"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Pharmacy Name" fullWidth required size="small"
                      error={!!errors.storeName} helperText={errors.storeName?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="description"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Description (Optional)" fullWidth multiline
                      rows={2}
                      size="small"
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="businessAddress"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Business Address" fullWidth required size="small"
                      error={!!errors.businessAddress} helperText={errors.businessAddress?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="businessPhone"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Business Phone" fullWidth required size="small"
                      error={!!errors.businessPhone} helperText={errors.businessPhone?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="businessEmail"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Business Email" type="email" fullWidth required size="small"
                      error={!!errors.businessEmail} helperText={errors.businessEmail?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="pharmacistName"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Pharmacist Name" fullWidth required size="small"
                      error={!!errors.pharmacistName} helperText={errors.pharmacistName?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <Controller
                  name="pharmacistLicenseNumber"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Pharmacist License Number" fullWidth required size="small"
                      error={!!errors.pharmacistLicenseNumber} helperText={errors.pharmacistLicenseNumber?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
            </Grid>
          </Box>
        );

      case 1:
        return (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
              Documents & Logo
            </Typography>
            {uploadProgress && (
              <Box sx={{ mb: 1 }}>
                <Typography variant="caption" color="text.secondary">{uploadProgress}</Typography>
                <LinearProgress sx={{ mt: 0.25 }} />
              </Box>
            )}
            <Grid container spacing={1.5}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Business License <Typography component="span" color="error.main">*</Typography>
                </Typography>
                {renderDropzone(licenseDropzone, 'Upload business license PDF or image', true, businessLicense, () => setBusinessLicense(null))}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Pharmacist License <Typography component="span" color="error.main">*</Typography>
                </Typography>
                {renderDropzone(pharmacistLicenseDropzone, 'Upload pharmacist license PDF or image', true, pharmacistLicense, () => setPharmacistLicense(null))}
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ fontWeight: 600 }}>
                  Store Logo (Optional)
                </Typography>
                {renderDropzone(logoDropzone, 'Upload store logo image', false, storeLogo, () => setStoreLogo(null))}
              </Grid>
            </Grid>
          </Box>
        );

      case 2:
        return (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
              Bank Details
            </Typography>
            <Grid container spacing={1.5}>
              <Grid item xs={12}>
                <Controller
                  name="bankName"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Bank Name" fullWidth required size="small"
                      error={!!errors.bankName} helperText={errors.bankName?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="bankAccountName"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Account Holder Name" fullWidth required size="small"
                      error={!!errors.bankAccountName} helperText={errors.bankAccountName?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name="bankAccountNumber"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Account Number" fullWidth required size="small"
                      error={!!errors.bankAccountNumber} helperText={errors.bankAccountNumber?.message}
                      disabled={submitting} />
                  )}
                />
              </Grid>
            </Grid>
          </Box>
        );

      case 3:
        const values = getValues();
        return (
          <Box>
            <Typography variant="subtitle2" sx={{ mb: 1.5, fontWeight: 600 }}>
              Review & Submit
            </Typography>
            <Card variant="outlined" sx={{ p: 1.5, mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>Pharmacy Info</Typography>
              <ReviewRow label="Name" value={values.storeName}  />
              <ReviewRow label="Description" value={values.description || '—'}  />
              <ReviewRow label="Address" value={values.businessAddress}  />
              <ReviewRow label="Phone" value={values.businessPhone}  />
              <ReviewRow label="Email" value={values.businessEmail}  />
              <ReviewRow label="Pharmacist" value={values.pharmacistName}  />
              <ReviewRow label="License #" value={values.pharmacistLicenseNumber}  />
            </Card>
            <Card variant="outlined" sx={{ p: 1.5, mb: 1 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>Documents</Typography>
              <ReviewRow label="Business License" value={businessLicense?.name || 'Uploaded'}  />
              <ReviewRow label="Pharmacist License" value={pharmacistLicense?.name || 'Uploaded'}  />
              <ReviewRow label="Store Logo" value={storeLogo?.name || 'Not provided'}  />
            </Card>
            <Card variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 0.5 }}>Bank Details</Typography>
              <ReviewRow label="Bank" value={values.bankName}  />
              <ReviewRow label="Account Name" value={values.bankAccountName}  />
              <ReviewRow label="Account Number" value={values.bankAccountNumber}  />
            </Card>
          </Box>
        );

      default:
        return null;
    }
  };

  return (
    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
    <Card
      sx={{
        maxWidth: 520,
        width: '100%',
        p: { xs: 1.5, sm: 2.5 },
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ textAlign: 'center', mb: { xs: 1, sm: 1.5 } }}>
        <Typography variant={isMobile ? 'subtitle1' : 'h5'} sx={{ fontWeight: 700, color: 'primary.main', lineHeight: 1.2 }}>
          Pharmacy Registration
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Complete all steps to register your pharmacy
        </Typography>
      </Box>

      <Stepper
        activeStep={activeStep}
        alternativeLabel
        sx={{
          mb: { xs: 1, sm: 1.5 },
          '& .MuiStepLabel-label': { fontSize: '0.7rem' },
        }}
      >
        {steps.map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>

      <Box sx={{ px: { xs: 0, sm: 0 } }}>
        {renderStepContent(activeStep)}
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: { xs: 1.5, sm: 2 }, gap: 1 }}>
        <Button
          disabled={activeStep === 0 || submitting || uploadingDocs}
          onClick={handleBack}
          variant="outlined"
          size={isMobile ? 'small' : 'medium'}
        >
          Back
        </Button>
        <Box sx={{ display: 'flex', gap: 1 }}>
          {activeStep < steps.length - 1 ? (
            <Button
              variant="contained"
              onClick={handleNext}
              disabled={submitting || uploadingDocs}
              size={isMobile ? 'small' : 'medium'}
            >
              {uploadingDocs ? 'Uploading...' : 'Next'}
            </Button>
          ) : (
            <Button
              variant="contained"
              onClick={handleSubmitForm}
              disabled={submitting || uploadingDocs}
              color="success"
              size={isMobile ? 'small' : 'medium'}
            >
              {submitting ? 'Submitting...' : 'Submit for Review'}
            </Button>
          )}
        </Box>
      </Box>
    </Card>
    </Box>
  );
};

const ReviewRow = ({ label, value }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.15 }}>
    <Typography variant="caption" color="text.secondary">{label}</Typography>
    <Typography variant="caption" sx={{ fontWeight: 500, textAlign: 'right', ml: 2 }}>{value}</Typography>
  </Box>
);

export default PharmacyRegistration;
