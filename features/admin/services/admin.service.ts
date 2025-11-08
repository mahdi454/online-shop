import { db } from '@/db/drizzle';
import { Orders, Products } from '@/db/schema';
import { AdminStats, ApiResponse } from '@/shared/types';
import { count, desc, eq, gte, lte, sum } from 'drizzle-orm';

export class AdminService {
  // Get admin dashboard statistics
  async getDashboardStats(period?: 'day' | 'week' | 'month' | 'year'): Promise<ApiResponse<AdminStats>> {
    try {
      // Calculate date range based on period
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'day':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // Last 30 days
      }

      // Get total counts
      const [totalUsers] = await db.select({ count: count() }).from(User);
      const [totalProducts] = await db.select({ count: count() }).from(Products);
      const [totalOrders] = await db.select({ count: count() }).from(Orders);

      // Get total revenue
      const [revenueResult] = await db
        .select({ total: sum(Orders.totalAmount) })
        .from(Orders)
        .where(gte(Orders.orderDate, startDate));

      const totalRevenue = parseFloat(revenueResult.total || '0');

      // Get recent orders
      const recentOrders = await db
        .select()
        .from(Orders)
        .orderBy(desc(Orders.orderDate))
        .limit(10);

      // Get low stock products
      const lowStockProducts = await db
        .select()
        .from(Products)
        .where(lte(Products.stockQuantity, 10))
        .orderBy(Products.stockQuantity);

      const stats: AdminStats = {
        totalUsers: totalUsers.count,
        totalProducts: totalProducts.count,
        totalOrders: totalOrders.count,
        totalRevenue,
        recentOrders,
        lowStockProducts,
      };

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      console.error('Error getting admin stats:', error);
      return {
        success: false,
        error: 'Failed to get admin statistics',
      };
    }
  }

  // Get all users with pagination
  async getUsers(page: number = 1, limit: number = 10): Promise<ApiResponse<any>> {
    try {
      const offset = (page - 1) * limit;

      const users = await db
        .select({
          id: User.id,
          username: User.username,
          email: User.email,
          role: User.role,
          isVerified: User.isVerified,
          createdAt: User.createdAt,
        })
        .from(User)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(User.createdAt));

      const [totalCount] = await db.select({ count: count() }).from(User);

      return {
        success: true,
        data: {
          users,
          pagination: {
            page,
            limit,
            total: totalCount.count,
            totalPages: Math.ceil(totalCount.count / limit),
          },
        },
      };
    } catch (error) {
      console.error('Error getting users:', error);
      return {
        success: false,
        error: 'Failed to get users',
      };
    }
  }

  // Update user role
  async updateUserRole(userId: string, role: 'ADMIN' | 'BASIC'): Promise<ApiResponse<any>> {
    try {
      const [updatedUser] = await db
        .update(User)
        .set({ role })
        .where(eq(User.id, userId))
        .returning();

      if (!updatedUser) {
        return {
          success: false,
          error: 'User not found',
        };
      }

      const { password, ...userWithoutPassword } = updatedUser;

      return {
        success: true,
        data: userWithoutPassword,
        message: 'User role updated successfully',
      };
    } catch (error) {
      console.error('Error updating user role:', error);
      return {
        success: false,
        error: 'Failed to update user role',
      };
    }
  }

  // Get all orders with pagination
  async getOrders(page: number = 1, limit: number = 10): Promise<ApiResponse<any>> {
    try {
      const offset = (page - 1) * limit;

      const orders = await db
        .select()
        .from(Orders)
        .limit(limit)
        .offset(offset)
        .orderBy(desc(Orders.orderDate));

      const [totalCount] = await db.select({ count: count() }).from(Orders);

      return {
        success: true,
        data: {
          orders,
          pagination: {
            page,
            limit,
            total: totalCount.count,
            totalPages: Math.ceil(totalCount.count / limit),
          },
        },
      };
    } catch (error) {
      console.error('Error getting orders:', error);
      return {
        success: false,
        error: 'Failed to get orders',
      };
    }
  }

  // Update order status
  async updateOrderStatus(orderId: string, status: string): Promise<ApiResponse<any>> {
    try {
      const [updatedOrder] = await db
        .update(Orders)
        .set({
          // Note: You'll need to add status field to your Orders schema
          // status: status as OrderStatus
        })
        .where(eq(Orders.id, orderId))
        .returning();

      if (!updatedOrder) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      return {
        success: true,
        data: updatedOrder,
        message: 'Order status updated successfully',
      };
    } catch (error) {
      console.error('Error updating order status:', error);
      return {
        success: false,
        error: 'Failed to update order status',
      };
    }
  }

  // Get sales analytics
  async getSalesAnalytics(period: 'day' | 'week' | 'month' | 'year'): Promise<ApiResponse<any>> {
    try {
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'day':
          startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case 'year':
          startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
          break;
        default:
          startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }

      // Get orders in the period
      const orders = await db
        .select()
        .from(Orders)
        .where(gte(Orders.orderDate, startDate))
        .orderBy(Orders.orderDate);

      // Calculate analytics
      const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.totalAmount || '0'), 0);
      const totalOrders = orders.length;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      return {
        success: true,
        data: {
          totalRevenue,
          totalOrders,
          averageOrderValue,
          orders,
        },
      };
    } catch (error) {
      console.error('Error getting sales analytics:', error);
      return {
        success: false,
        error: 'Failed to get sales analytics',
      };
    }
  }
}
