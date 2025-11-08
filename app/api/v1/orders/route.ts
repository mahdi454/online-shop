import { OrdersService } from '@/features/orders/services/orders.service';
import { createApiResponse, createErrorResponse, withAuth, withCors, withLogging } from '@/lib/api/middleware';
import { createOrderSchema } from '@/lib/api/validators';
import { NextRequest } from 'next/server';

const ordersService = new OrdersService();

// GET /api/v1/orders - Get user's orders
export const GET = withLogging(withCors(withAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status');

    const result = await ordersService.getUserOrders(user.id, page, limit);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to get orders', 400);
    }

    return createApiResponse(result.data, 'Orders retrieved successfully');
  } catch (error) {
    console.error('Error in GET /api/v1/orders:', error);
    return createErrorResponse('Internal server error', 500);
  }
})));

// POST /api/v1/orders - Create new order
export const POST = withLogging(withCors(withAuth(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json();

    // Validate request body
    const validatedData = createOrderSchema.parse(body);

    const orderData = {
      userId: user.id,
      shippingAddressId: validatedData.shippingAddressId,
      paymentMethod: validatedData.paymentMethod,
      items: validatedData.items,
    };

    const result = await ordersService.createOrder(orderData);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to create order', 400);
    }

    return createApiResponse(result.data, result.message, 201);
  } catch (error) {
    console.error('Error in POST /api/v1/orders:', error);
    if (error instanceof Error && error.message.includes('Validation error')) {
      return createErrorResponse(error.message, 400);
    }
    return createErrorResponse('Internal server error', 500);
  }
})));









