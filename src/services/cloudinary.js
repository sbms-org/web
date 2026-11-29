const _cloudinaryCloudName = 'dinhytdqm';
const _cloudinaryUploadPreset = 'ml_default';
const _cloudinaryApiKey = '469711434959164';
const _cloudinaryUploadUrl = `https://api.cloudinary.com/v1_1/${_cloudinaryCloudName}/image/upload`;

export const cloudinaryService = {
  /**
   * Upload a file to Cloudinary
   * @param {File} file - The file to upload
   * @returns {Promise<string>} The secure URL of the uploaded file
   */
  uploadFile: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', _cloudinaryUploadPreset);
    formData.append('api_key', _cloudinaryApiKey);

    const response = await fetch(_cloudinaryUploadUrl, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || 'Failed to upload file to Cloudinary');
    }

    const data = await response.json();
    return data.secure_url;
  },

  /**
   * Upload multiple files to Cloudinary
   * @param {File[]} files - Array of files to upload
   * @returns {Promise<string[]>} Array of secure URLs
   */
  uploadMultiple: async (files) => {
    const uploadPromises = files.map(file => cloudinaryService.uploadFile(file));
    return Promise.all(uploadPromises);
  },
};
