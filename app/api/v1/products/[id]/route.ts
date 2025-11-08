import { ProductsService } from '@/features/products/services/products.service';
import { createApiResponse, createErrorResponse, withCors, withLogging } from '@/lib/api/middleware';
import { NextRequest } from 'next/server';

const productsService = new ProductsService();

// GET /api/v1/products/[id] - Get product by ID
export const GET = withLogging(withCors(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  try {
    const { id } = params;

    if (!id) {
      return createErrorResponse('Product ID is required', 400);
    }

    const result = await productsService.getProductById(id);

    if (!result.success) {
      return createErrorResponse(result.error || 'Product not found', 404);
    }

    return createApiResponse(result.data, 'Product retrieved successfully');
  } catch (error) {
    console.error('Error in GET /api/v1/products/[id]:', error);
    return createErrorResponse('Internal server error', 500);
  }
}));

// PUT /api/v1/products/[id] - Update product (Admin only)
export const PUT = withLogging(withCors(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  try {
    const { id } = params;
    const body = await request.json();
    const { updateProductSchema } = await import('@/lib/api/validators');

    if (!id) {
      return createErrorResponse('Product ID is required', 400);
    }

    // Validate request body
    const validatedData = updateProductSchema.parse(body);

    const result = await productsService.updateProduct(id, validatedData);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to update product', 400);
    }

    return createApiResponse(result.data, result.message);
  } catch (error) {
    console.error('Error in PUT /api/v1/products/[id]:', error);
    if (error instanceof Error && error.message.includes('Validation error')) {
      return createErrorResponse(error.message, 400);
    }
    return createErrorResponse('Internal server error', 500);
  }
}));

// DELETE /api/v1/products/[id] - Delete product (Admin only)
export const DELETE = withLogging(withCors(async (
  request: NextRequest,
  { params }: { params: { id: string } }
) => {
  try {
    const { id } = params;

    if (!id) {
      return createErrorResponse('Product ID is required', 400);
    }

    const result = await productsService.deleteProduct(id);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to delete product', 400);
    }

    return createApiResponse(result.data, result.message);
  } catch (error) {
    console.error('Error in DELETE /api/v1/products/[id]:', error);
    return createErrorResponse('Internal server error', 500);
  }
}));
