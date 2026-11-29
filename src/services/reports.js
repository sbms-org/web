import { supabase } from "./supabase";
import settingsClient from "./settingsClient";

const getSellerId = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  const { data: seller } = await supabase
    .from("sellers")
    .select("id")
    .eq("user_id", user?.id)
    .single();
  return seller?.id;
};

export const reportService = {
  getSalesReport: async ({ startDate, endDate } = {}) => {
    try {
      const sellerId = await getSellerId();

      let query = supabase
        .from("order_items")
        .select("created_at, price_at_purchase, quantity, order:orders!inner(order_status, payment_status, total_amount)")
        .eq("seller_id", sellerId)
        .eq("order.payment_status", "paid");

      if (startDate) query = query.gte("created_at", startDate);
      if (endDate) query = query.lte("created_at", endDate);

      const { data, error } = await query.order("created_at", { ascending: true });

      if (error) throw error;

      const totalSales = (data || []).reduce((acc, curr) => acc + (Number(curr.price_at_purchase) * curr.quantity), 0);
      const totalOrders = new Set((data || []).map(d => d.order_id)).size;
      const averageOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

      const dataByDate = {};
      (data || []).forEach(item => {
        const date = item.created_at.split('T')[0];
        if (!dataByDate[date]) {
          dataByDate[date] = { date, orderCount: 0, totalSales: 0, itemsSold: 0 };
        }
        dataByDate[date].orderCount += 1;
        dataByDate[date].totalSales += Number(item.price_at_purchase) * item.quantity;
        dataByDate[date].itemsSold += item.quantity;
        dataByDate[date].averageOrderValue = dataByDate[date].totalSales / dataByDate[date].orderCount;
      });

      const salesData = Object.values(dataByDate).sort((a, b) => b.date.localeCompare(a.date));
      const chartData = Object.values(dataByDate).sort((a, b) => a.date.localeCompare(b.date)).map(d => ({
        name: d.date,
        value: d.totalSales
      }));

      return {
        data: {
          totalSales,
          totalOrders,
          averageOrderValue,
          salesData,
          chartData,
          total: salesData.length
        }
      };
    } catch (error) {
      console.error("Error in getSalesReport:", error);
      throw error;
    }
  },

  getProductPerformance: async ({ limit = 10, sortBy = "sold_count" } = {}) => {
    try {
      const sellerId = await getSellerId();

      const { data: topSelling, count: topSellingTotal } = await supabase
        .from("products")
        .select("*, category:categories(name)", { count: "exact" })
        .eq("seller_id", sellerId)
        .order("sold_count", { ascending: false })
        .limit(limit);

      const { data: lowStock, count: lowStockTotal } = await supabase
        .from("products")
        .select("*, category:categories(name)", { count: "exact" })
        .eq("seller_id", sellerId)
        .lt("quantity", await settingsClient.getNumber('low_stock_threshold', 10))
        .order("quantity", { ascending: true })
        .limit(limit);

      const { count: totalProducts } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("seller_id", sellerId);

      const { data: viewsData } = await supabase
        .from("products")
        .select("views")
        .eq("seller_id", sellerId);
      const totalViews = (viewsData || []).reduce((acc, curr) => acc + (curr.views || 0), 0);

      const processedTopSelling = (topSelling || []).map(p => ({
        ...p,
        category: p.category?.name,
        unitsSold: p.sold_count,
        revenue: p.sold_count * Number(p.price),
        stock: p.quantity
      }));

      const processedLowStock = await Promise.all((lowStock || []).map(async p => ({
        ...p,
        category: p.category?.name,
        stock: p.quantity,
        minStock: await settingsClient.getNumber('low_stock_threshold', 10)
      })));

      return {
        data: {
          topSelling: processedTopSelling,
          topSellingTotal: topSellingTotal || 0,
          lowStock: processedLowStock,
          lowStockTotal: lowStockTotal || 0,
          mostViewed: processedTopSelling,
          mostViewedTotal: topSellingTotal || 0,
          totalProducts: totalProducts || 0,
          lowStockCount: lowStockTotal || 0,
          totalViews
        }
      };
    } catch (error) {
      console.error("Error in getProductPerformance:", error);
      throw error;
    }
  },

  getProductAnalytics: async (id) => {
    try {
      const { data: product, error: productError } = await supabase
        .from("products")
        .select("*, category:categories(name)")
        .eq("id", id)
        .single();

      if (productError) throw productError;

      const { data: orders, error: ordersError } = await supabase
        .from("order_items")
        .select("*, order:orders(*, profile:profiles!user_id(email))")
        .eq("product_id", id)
        .order("created_at", { ascending: false });

      if (ordersError) throw ordersError;

      const totalRevenue = (orders || []).reduce((acc, curr) => acc + (Number(curr.price_at_purchase) * curr.quantity), 0);
      const totalSold = (orders || []).reduce((acc, curr) => acc + curr.quantity, 0);
      const uniqueOrders = new Set((orders || []).map(o => o.order_id)).size;

      const stats = {
        totalRevenue,
        totalSold,
        totalOrders: uniqueOrders,
        avgOrderValue: uniqueOrders > 0 ? totalRevenue / uniqueOrders : 0
      };

      const last30Days = [...Array(30)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (29 - i));
        d.setHours(0, 0, 0, 0);
        return {
          date: d.toISOString().split('T')[0],
          revenue: 0,
          units: 0
        };
      });

      (orders || []).forEach(order => {
        const dateStr = new Date(order.created_at).toISOString().split('T')[0];
        const dayEntry = last30Days.find(d => d.date === dateStr);
        if (dayEntry) {
          dayEntry.revenue += Number(order.price_at_purchase) * order.quantity;
          dayEntry.units += order.quantity;
        }
      });

      const recentOrders = (orders || []).slice(0, 10).map(o => ({
        orderId: o.order_id.substring(0, 8),
        date: o.created_at,
        customer: o.order?.profile?.email || 'Guest',
        quantity: o.quantity,
        amount: Number(o.price_at_purchase) * o.quantity,
        status: o.order?.order_status || 'pending'
      }));

      return {
        data: {
          product: {
            ...product,
            category: product.category?.name,
            stock: product.quantity
          },
          stats,
          salesTrend: last30Days,
          recentOrders
        }
      };
    } catch (error) {
      console.error("Error in getProductAnalytics:", error);
      throw error;
    }
  },

  getSellerPerformance: async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { data: seller } = await supabase
        .from("sellers")
        .select("*, profile:profiles!user_id(first_name, last_name, email)")
        .eq("user_id", user?.id)
        .single();

      if (!seller) throw new Error("Seller not found");

      const { count: totalProducts } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("seller_id", seller.id);

      const { data: orderItems } = await supabase
        .from("order_items")
        .select("price_at_purchase, quantity")
        .eq("seller_id", seller.id);

      const totalRevenue = (orderItems || []).reduce((acc, item) => acc + (Number(item.price_at_purchase) * item.quantity), 0);
      const totalOrders = new Set((orderItems || []).map(o => o.order_id)).size;

      const sellerData = {
        id: seller.id,
        businessName: seller.store_name,
        ownerName: `${seller.profile?.first_name || ''} ${seller.profile?.last_name || ''}`.trim() || 'Unknown',
        email: seller.profile?.email,
        logo: seller.store_logo,
        totalRevenue,
        totalOrders,
        productsSold: totalProducts || 0,
        averageRating: Number(seller.rating || 0),
        totalReviews: seller.total_reviews || 0,
        status: seller.approval_status === 'approved' ? 'active' : 'inactive'
      };

      return {
        data: {
          myPerformance: sellerData,
          totalProducts: totalProducts || 0,
          totalRevenue,
          totalOrders
        }
      };
    } catch (error) {
      console.error("Error in getSellerPerformance:", error);
      throw error;
    }
  },

  exportReport: async (type, params) => {
    switch (type) {
      case "sales":
        return await reportService.getSalesReport(params);
      case "products":
        return await reportService.getProductPerformance(params);
      case "sellers":
        return await reportService.getSellerPerformance(params);
      default:
        throw new Error("Unsupported report type.");
    }
  },
};
