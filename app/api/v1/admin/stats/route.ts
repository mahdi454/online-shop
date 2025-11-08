import { AdminService } from '@/features/admin/services/admin.service';
import { createApiResponse, createErrorResponse, withAdminAuth, withCors, withLogging } from '@/lib/api/middleware';
import { adminStatsQuerySchema } from '@/lib/api/validators';
import { NextRequest } from 'next/server';

const adminService = new AdminService();

// GET /api/v1/admin/stats - Get admin dashboard statistics
export const GET = withLogging(withCors(withAdminAuth(async (request: NextRequest, user: any) => {
  try {
    const { searchParams } = new URL(request.url);
    const params = {
      period: searchParams.get('period'),
      startDate: searchParams.get('startDate'),
      endDate: searchParams.get('endDate'),
    };

    // Validate query parameters
    const validatedParams = adminStatsQuerySchema.parse(params);

    const result = await adminService.getDashboardStats(validatedParams.period);

    if (!result.success) {
      return createErrorResponse(result.error || 'Failed to get admin statistics', 400);
    }

    return createApiResponse(result.data, 'Admin statistics retrieved successfully');
  } catch (error) {
    console.error('Error in GET /api/v1/admin/stats:', error);
    if (error instanceof Error && error.message.includes('Validation error')) {
      return createErrorResponse(error.message, 400);
    }
    return createErrorResponse('Internal server error', 500);
  }
})));
