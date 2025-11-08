import { AddressesService } from '@/features/orders/services/addresses.service';
import { createApiResponse, createErrorResponse, withAuth, withCors, withLogging } from '@/lib/api/middleware';
import { createAddressSchema } from '@/lib/api/validators';
import { NextRequest } from 'next/server';

const addressesService = new AddressesService();

// GET /api/v1/orders/addresses - Get user's addresses
export const GET = withLogging(withCors(withAuth(async (request: NextRequest, user: any) => {
  try {
    const result = await addressesService.getUserAddresses(user.id);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to get addresses', 400);
    }

    return createApiResponse(result.data, 'Addresses retrieved successfully');
  } catch (error) {
    console.error('Error in GET /api/v1/orders/addresses:', error);
    return createErrorResponse('Internal server error', 500);
  }
})));

// POST /api/v1/orders/addresses - Create new address
export const POST = withLogging(withCors(withAuth(async (request: NextRequest, user: any) => {
  try {
    const body = await request.json();

    // Validate request body
    const validatedData = createAddressSchema.parse(body);

    const addressData = {
      userId: user.id,
      ...validatedData,
    };

    const result = await addressesService.createAddress(addressData);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to create address', 400);
    }

    return createApiResponse(result.data, result.message, 201);
  } catch (error) {
    console.error('Error in POST /api/v1/orders/addresses:', error);
    if (error instanceof Error && error.message.includes('Validation error')) {
      return createErrorResponse(error.message, 400);
    }
    return createErrorResponse('Internal server error', 500);
  }
})));









