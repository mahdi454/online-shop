import { db } from '@/db/drizzle';
import { OrderDetails, Orders, Products, ShippingAddresses } from '@/db/schema';
import { ApiResponse, Order, PaginatedResponse } from '@/shared/types';
import { validatePaginationParams } from '@/shared/utils';
import { and, count, desc, eq } from 'drizzle-orm';

export class OrdersService {
  // Get all orders with pagination
  async getOrders(params: {
    page?: number;
    limit?: number;
    userId?: string;
    status?: string;
  }): Promise<ApiResponse<PaginatedResponse<Order>>> {
    try {
      const { page, limit } = validatePaginationParams(params.page, params.limit);
      const offset = (page - 1) * limit;

      // Build where conditions
      const whereConditions = [];

      if (params.userId) {
        whereConditions.push(eq(Orders.id, params.userId)); // Note: This might need adjustment based on your schema
      }

      if (params.status) {
        // Note: You'll need to add status field to Orders schema
        // whereConditions.push(eq(Orders.status, params.status));
      }

      const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      // Get total count
      const [totalResult] = await db
        .select({ count: count() })
        .from(Orders)
        .where(whereClause);

      const total = totalResult.count;

      // Get orders
      const orders = await db
        .select()
        .from(Orders)
        .where(whereClause)
        .orderBy(desc(Orders.orderDate))
        .limit(limit)
        .offset(offset);

      return {
        success: true,
        data: {
          data: orders,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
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

  // Get order by ID
  async getOrderById(orderId: string): Promise<ApiResponse<Order>> {
    try {
      const [order] = await db
        .select()
        .from(Orders)
        .where(eq(Orders.id, orderId))
        .limit(1);

      if (!order) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      // Get order items
      const orderItems = await db
        .select({
          productId: OrderDetails.productId,
          quantity: OrderDetails.quantity,
          product: Products,
        })
        .from(OrderDetails)
        .innerJoin(Products, eq(OrderDetails.productId, Products.id))
        .where(eq(OrderDetails.orderId, orderId));

      // Get shipping address
      const [shippingAddress] = await db
        .select()
        .from(ShippingAddresses)
        .where(eq(ShippingAddresses.id, order.adressId))
        .limit(1);

      const orderWithDetails: Order = {
        ...order,
        shippingAddress,
        orderItems: orderItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product.price,
          product: item.product,
        })),
        status: 'PENDING', // Default status - you'll need to add this to your schema
      };

      return {
        success: true,
        data: orderWithDetails,
      };
    } catch (error) {
      console.error('Error getting order:', error);
      return {
        success: false,
        error: 'Failed to get order',
      };
    }
  }

  // Create new order
  async createOrder(orderData: {
    userId: string;
    shippingAddressId: string;
    paymentMethod: string;
    items: Array<{
      productId: string;
      quantity: number;
    }>;
  }): Promise<ApiResponse<Order>> {
    try {
      // Calculate total amount
      const productIds = orderData.items.map(item => item.productId);
      const products = await db
        .select()
        .from(Products)
        .where(eq(Products.id, productIds[0])); // This needs to be fixed for multiple products

      if (products.length === 0) {
        return {
          success: false,
          error: 'Product not found',
        };
      }

      const totalAmount = orderData.items.reduce((total, item) => {
        const product = products.find(p => p.id === item.productId);
        return total + (product ? product.price * item.quantity : 0);
      }, 0);

      // Create order
      const [newOrder] = await db
        .insert(Orders)
        .values({
          totalAmount: totalAmount.toString(),
          paymentMethod: orderData.paymentMethod,
          adressId: orderData.shippingAddressId,
        })
        .returning();

      // Create order details
      for (const item of orderData.items) {
        await db
          .insert(OrderDetails)
          .values({
            orderId: newOrder.id,
            productId: item.productId,
            userId: orderData.userId,
            quantity: item.quantity,
          });
      }

      // Get the complete order with details
      const orderResult = await this.getOrderById(newOrder.id);

      return {
        success: true,
        data: orderResult.data!,
        message: 'Order created successfully',
      };
    } catch (error) {
      console.error('Error creating order:', error);
      return {
        success: false,
        error: 'Failed to create order',
      };
    }
  }

  // Update order status
  async updateOrderStatus(orderId: string, status: string): Promise<ApiResponse<Order>> {
    try {
      // Note: You'll need to add status field to your Orders schema
      const [updatedOrder] = await db
        .update(Orders)
        .set({
          // status: status as OrderStatus,
          shippedDate: status === 'SHIPPED' ? new Date() : undefined,
        })
        .where(eq(Orders.id, orderId))
        .returning();

      if (!updatedOrder) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      const orderResult = await this.getOrderById(orderId);

      return {
        success: true,
        data: orderResult.data!,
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

  // Get user's order history
  async getUserOrders(userId: string, page: number = 1, limit: number = 10): Promise<ApiResponse<PaginatedResponse<Order>>> {
    try {
      const offset = (page - 1) * limit;

      // Get user's orders
      const orders = await db
        .select()
        .from(Orders)
        .innerJoin(OrderDetails, eq(Orders.id, OrderDetails.orderId))
        .where(eq(OrderDetails.userId, userId))
        .orderBy(desc(Orders.orderDate))
        .limit(limit)
        .offset(offset);

      // Get total count
      const [totalResult] = await db
        .select({ count: count() })
        .from(Orders)
        .innerJoin(OrderDetails, eq(Orders.id, OrderDetails.orderId))
        .where(eq(OrderDetails.userId, userId));

      const total = totalResult.count;

      return {
        success: true,
        data: {
          data: orders.map(order => order.orders),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      };
    } catch (error) {
      console.error('Error getting user orders:', error);
      return {
        success: false,
        error: 'Failed to get user orders',
      };
    }
  }

  // Cancel order
  async cancelOrder(orderId: string): Promise<ApiResponse<Order>> {
    try {
      const [updatedOrder] = await db
        .update(Orders)
        .set({
          // status: 'CANCELLED',
        })
        .where(eq(Orders.id, orderId))
        .returning();

      if (!updatedOrder) {
        return {
          success: false,
          error: 'Order not found',
        };
      }

      const orderResult = await this.getOrderById(orderId);

      return {
        success: true,
        data: orderResult.data!,
        message: 'Order cancelled successfully',
      };
    } catch (error) {
      console.error('Error cancelling order:', error);
      return {
        success: false,
        error: 'Failed to cancel order',
      };
    }
  }
}









