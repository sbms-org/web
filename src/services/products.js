import { supabase } from './supabase';

/**
 * Product Management Service using Supabase
 * Handles CRUD for products, brands, and variant attributes
 */
export const productService = {
  /**
   * Get all products with optional filters and pagination
   * Only returns products from pharmacies with active subscriptions
   */
  getProducts: async ({
    page = 1,
    limit = 10,
    search = "",
    category = "",
    status = "",
    seller_id = "",
    mobile = false,
  } = {}) => {
    // For mobile app, filter by active pharmacy subscriptions
    if (mobile) {
      const { data: activeSubs } = await supabase
        .from('pharmacy_subscriptions')
        .select('pharmacy_id')
        .eq('status', 'active')
        .or('subscription_end_date.is.null,subscription_end_date.gt.' + new Date().toISOString());

      const activePharmacyIds = activeSubs?.map(s => s.pharmacy_id) || [];

      if (activePharmacyIds.length === 0) {
        return { 
          products: [], 
          total: 0,
          pagination: {
            page,
            limit,
            total: 0
          }
        };
      }

      let query = supabase
        .from('products')
        .select('*, sellers(store_name), categories(name)', { count: 'exact' })
        .in('seller_id', activePharmacyIds);

      if (search) query = query.ilike('name', `%${search}%`);
      if (category) query = query.eq('category_id', category);
      if (status) query = query.eq('approval_status', status);

      const from = (page - 1) * limit;
      const to = from + limit - 1;

      const { data, count, error } = await query
        .order("created_at", { ascending: false })
        .range(from, to);

      if (error) throw error;
      
      return { 
        products: data, 
        total: count,
        pagination: {
          page,
          limit,
          total: count
        }
      };
    }

    // Desktop/web behavior (no subscription filtering)
    let query = supabase
      .from('products')
      .select('*, sellers(store_name), categories(name)', { count: 'exact' });

    if (search) query = query.ilike('name', `%${search}%`);
    if (category) query = query.eq('category_id', category);
    if (status) query = query.eq('approval_status', status);
    if (seller_id) query = query.eq('seller_id', seller_id);

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, count, error } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;
    
    return { 
      products: data, 
      total: count,
      pagination: {
        page,
        limit,
        total: count
      }
    };
  },

  /**
   * Helper to upload multiple product images
   */
  uploadProductImages: async (files) => {
    const uploadPromises = files.map(async (file) => {
      const fileName = `${Date.now()}_${file.name}`;
      const filePath = `products/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from('products')
        .upload(filePath, file);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('products')
        .getPublicUrl(filePath);
        
      return publicUrl;
    });
    
    return Promise.all(uploadPromises);
  },

  /**
   * Create a new product handling FormData (images)
   */
  createProduct: async (payload) => {
    let productData = payload;

    if (payload instanceof FormData) {
      const imageFiles = payload.getAll('images').filter(img => img instanceof File);
      const imageUrls = imageFiles.length > 0 ? await productService.uploadProductImages(imageFiles) : [];

      productData = Object.fromEntries(payload.entries());

      // Remove fields with no DB column
      delete productData.images;
      delete productData.has_variants;
      delete productData.variants;

      // Map stock → quantity
      if (productData.stock) {
        productData.quantity = parseInt(productData.stock, 10) || 0;
        delete productData.stock;
      }

      // Map status → is_published
      if (productData.status) {
        productData.is_published = productData.status !== 'inactive';
        delete productData.status;
      }

      // New products are auto approved
      productData.approval_status = 'approved';
      productData.images = imageUrls;
      if (productData.price) productData.price = parseFloat(productData.price);
    } else {
      productData.approval_status = productData.approval_status || 'approved';
    }

    if (!productData.expiry_date) {
      delete productData.expiry_date;
    }

    const { data: product, error } = await supabase
      .from('products')
      .insert([productData])
      .select()
      .single();

    if (error) throw error;
    return product;
  },

  updateProduct: async (id, payload) => {
    let productData = payload;

    if (payload instanceof FormData) {
      const allImages = payload.getAll('images');
      const newImages = allImages.filter(img => img instanceof File);
      const existingImages = allImages.filter(img => typeof img === 'string');

      const newImageUrls = newImages.length > 0 ? await productService.uploadProductImages(newImages) : [];

      productData = Object.fromEntries(payload.entries());

      // Remove fields with no DB column
      delete productData.images;
      delete productData.has_variants;
      delete productData.variants;

      // Map stock → quantity
      if (productData.stock) {
        productData.quantity = parseInt(productData.stock, 10) || 0;
        delete productData.stock;
      }

      // Map status → is_published
      if (productData.status) {
        productData.is_published = productData.status !== 'inactive';
        delete productData.status;
      }

      productData.images = [...existingImages, ...newImageUrls];
      if (productData.price) productData.price = parseFloat(productData.price);
    }

    if (!productData.expiry_date) {
      delete productData.expiry_date;
    }

    const { data: product, error } = await supabase
      .from('products')
      .update(productData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return product;
  },

  /**
   * Get pending products awaiting approval
   */
  getPendingProducts: async (seller_id = null) => {
    let query = supabase
      .from('products')
      .select('*, sellers(store_name)')
      .eq('approval_status', 'pending');

    if (seller_id) {
      query = query.eq('seller_id', seller_id);
    }

    const { data, error } = await query
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  /**
   * Approve a product
   */
  approveProduct: async (id) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('products')
      .update({
        approval_status: 'approved',
        approved_by: user?.id,
        approved_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Reject a product with reason
   */
  rejectProduct: async (id, reason) => {
    const { data, error } = await supabase
      .from('products')
      .update({
        approval_status: 'rejected',
        rejection_reason: reason,
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  /**
   * Delete a product
   */
  deleteProduct: async (id) => {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  getBrands: async () => {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .order('name', { ascending: true });
    if (error) throw error;
    return data;
  },

  createBrand: async (data) => {
    const { data: brand, error } = await supabase
      .from('brands')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return brand;
  },

  updateBrand: async (id, data) => {
    const { data: brand, error } = await supabase
      .from('brands')
      .update(data)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return brand;
  },

  deleteBrand: async (id) => {
    const { error } = await supabase.from('brands').delete().eq('id', id);
    if (error) throw error;
  },

  getAttributes: async () => {
    const { data, error } = await supabase
      .from('variant_options')
      .select('*')
      .order('option_name', { ascending: true });
    if (error) throw error;
    return data;
  },

  createAttribute: async (data) => {
    const { data: attribute, error } = await supabase
      .from('variant_options')
      .insert([data])
      .select()
      .single();
    if (error) throw error;
    return attribute;
  },

  updateAttribute: async (id, data) => {
    const { data: attribute, error } = await supabase
      .from('variant_options')
      .update(data)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return attribute;
  },

  deleteAttribute: async (id) => {
    const { error } = await supabase.from('variant_options').delete().eq('id', id);
    if (error) throw error;
  },
};
