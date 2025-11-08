import { ProductsService } from '@/features/products/services/products.service';
import { createApiResponse, createErrorResponse, withCors, withLogging } from '@/lib/api/middleware';
import { productQuerySchema } from '@/lib/api/validators';
import { NextRequest } from 'next/server';

const productsService = new ProductsService();

// GET /api/v1/products - Get all products with pagination and filters
export const GET = withLogging(withCors(async (request: NextRequest) => {
  try {
    const { searchParams } = new URL(request.url);
    const params = {
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      search: searchParams.get('search'),
      category: searchParams.get('category'),
      sortBy: searchParams.get('sortBy'),
      sortOrder: searchParams.get('sortOrder'),
      minPrice: searchParams.get('minPrice'),
      maxPrice: searchParams.get('maxPrice'),
    };

    // Validate query parameters
    const validatedParams = productQuerySchema.parse(params);

    const result = await productsService.getProducts(validatedParams);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to get products', 400);
    }

    return createApiResponse(result.data, 'Products retrieved successfully');
  } catch (error) {
    console.error('Error in GET /api/v1/products:', error);
    return createErrorResponse('Internal server error', 500);
  }
}));

// POST /api/v1/products - Create new product (Admin only)
export const POST = withLogging(withCors(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { createProductSchema } = await import('@/lib/api/validators');

    // Validate request body
    const validatedData = createProductSchema.parse(body);

    const result = await productsService.createProduct(validatedData);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to create product', 400);
    }

    return createApiResponse(result.data, result.message, 201);
  } catch (error) {
    console.error('Error in POST /api/v1/products:', error);
    if (error instanceof Error && error.message.includes('Validation error')) {
      return createErrorResponse(error.message, 400);
    }
    return createErrorResponse('Internal server error', 500);
  }
}));
