import { supabase } from "./supabase";

/**
 * Dashboard Service
 * Handles stats and overview metrics using Supabase
 * Seller-specific dashboard data
 */
export const dashboardService = {
  /**
   * Get dashboard statistics including KPI counts and trends
   */
  getStats: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: seller } = await supabase
        .from("sellers")
        .select("id")
        .eq("user_id", user?.id)
        .single();
      const sellerId = seller?.id;

      const [products, orders, revenue, prescriptions] = await Promise.all([
        supabase.from("products").select("id", { count: "exact", head: true }).eq("seller_id", sellerId),
        supabase.from("order_items").select("order_id", { count: "exact", head: true, distinct: true }).eq("seller_id", sellerId),
        supabase.from("order_items").select("price_at_purchase, quantity").eq("seller_id", sellerId),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("prescription_status", "pending").eq("seller_id", sellerId)
      ]);

      const totalRevenue = (revenue.data || []).reduce((acc, item) => acc + (Number(item.price_at_purchase) * Number(item.quantity)), 0);

      return {
        products: products.count || 0,
        orders: orders.count || 0,
        revenue: totalRevenue,
        pendingPrescriptions: prescriptions.count || 0,
        trends: {
          products: { value: 8, direction: 'up' },
          orders: { value: 15, direction: 'up' },
          revenue: { value: 20, direction: 'up' }
        }
      };
    } catch (error) {
      console.error("Error in getStats:", error);
      throw error;
    }
  },

  /**
   * Get dashboard overview with charts and tables
   */
  getOverview: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: seller } = await supabase
        .from("sellers")
        .select("id")
        .eq("user_id", user?.id)
        .single();
      const sellerId = seller?.id;

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [ordersResult, productsResult] = await Promise.all([
        supabase
          .from("order_items")
          .select("*, orders(*, profiles(first_name, last_name, email))")
          .eq("seller_id", sellerId)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("products")
          .select("*, categories(name), sellers(store_name)")
          .eq("seller_id", sellerId)
          .order("created_at", { ascending: false })
          .limit(5)
      ]);

      // Normalize order_items to parent order format
      const processedOrders = (ordersResult.data || []).map(item => ({
        id: item.orders?.id || item.order_id,
        created_at: item.created_at,
        total_amount: Number(item.price_at_purchase) * Number(item.quantity),
        order_status: item.orders?.order_status || 'pending',
        profiles: item.orders?.profiles
      }));

      return {
        recentOrders: processedOrders,
        latestProducts: productsResult.data || []
      };
    } catch (error) {
      console.error("Error in getOverview:", error);
      throw error;
    }
  }
};
