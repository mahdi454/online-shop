import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { ApiResponse } from '@/shared/types';
import { getServerSession } from 'next-auth';
import { NextRequest, NextResponse } from 'next/server';

// API Response helper
export function createApiResponse<T>(
  data?: T,
  message?: string,
  status: number = 200
): NextResponse<ApiResponse<T>> {
  return NextResponse.json(
    {
      success: status >= 200 && status < 300,
      data,
      message,
    },
    { status }
  );
}

// Error response helper
export function createErrorResponse(
  error: string,
  status: number = 400
): NextResponse<ApiResponse> {
  return NextResponse.json(
    {
      success: false,
      error,
    },
    { status }
  );
}

// Auth middleware
export async function withAuth(
  request: NextRequest,
  handler: (request: NextRequest, user: any) => Promise<NextResponse>
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401);
    }

    return await handler(request, session.user);
  } catch (error) {
    console.error('Auth middleware error:', error);
    return createErrorResponse('Internal server error', 500);
  }
}

// Admin middleware
export async function withAdminAuth(
  request: NextRequest,
  handler: (request: NextRequest, user: any) => Promise<NextResponse>
) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return createErrorResponse('Unauthorized', 401);
    }

    if (session.user.role !== 'ADMIN') {
      return createErrorResponse('Forbidden - Admin access required', 403);
    }

    return await handler(request, session.user);
  } catch (error) {
    console.error('Admin auth middleware error:', error);
    return createErrorResponse('Internal server error', 500);
  }
}

// Rate limiting middleware (simple in-memory implementation)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

export function withRateLimit(
  maxRequests: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
) {
  return function (
    request: NextRequest,
    handler: (request: NextRequest) => Promise<NextResponse>
  ) {
    const ip = request.ip || request.headers.get('x-forwarded-for') || 'unknown';
    const now = Date.now();
    const windowStart = now - windowMs;

    // Clean up old entries
    for (const [key, value] of rateLimitMap.entries()) {
      if (value.resetTime < windowStart) {
        rateLimitMap.delete(key);
      }
    }

    const current = rateLimitMap.get(ip);

    if (!current) {
      rateLimitMap.set(ip, { count: 1, resetTime: now });
      return handler(request);
    }

    if (current.resetTime < windowStart) {
      rateLimitMap.set(ip, { count: 1, resetTime: now });
      return handler(request);
    }

    if (current.count >= maxRequests) {
      return createErrorResponse('Too many requests', 429);
    }

    current.count++;
    return handler(request);
  };
}

// CORS middleware
export function withCors(handler: (request: NextRequest) => Promise<NextResponse>) {
  return async function (request: NextRequest) {
    const response = await handler(request);

    response.headers.set('Access-Control-Allow-Origin', '*');
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    return response;
  };
}

// Request logging middleware
export function withLogging(handler: (request: NextRequest) => Promise<NextResponse>) {
  return async function (request: NextRequest) {
    const start = Date.now();
    const method = request.method;
    const url = request.url;

    console.log(`[${method}] ${url} - Started`);

    try {
      const response = await handler(request);
      const duration = Date.now() - start;
      console.log(`[${method}] ${url} - ${response.status} - ${duration}ms`);
      return response;
    } catch (error) {
      const duration = Date.now() - start;
      console.error(`[${method}] ${url} - Error - ${duration}ms`, error);
      throw error;
    }
  };
}
