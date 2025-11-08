import { AuthService } from "@/features/auth/services/auth.service";
import {
  createApiResponse,
  createErrorResponse,
  withCors,
  withLogging,
} from "@/lib/api/middleware";
import { signInSchema} from "@/lib/api/validators";
import { NextRequest } from "next/server";

const authService = new AuthService();

// POST /api/v1/auth/signin - Sign in user
export const POST = withLogging(
  withCors(async (request: NextRequest) => {
    try {
      const body = await request.json();
      // Validate request body
      const validatedData = signInSchema.parse(body);

      const result = await authService.authenticateUser(validatedData);

      if (!result.success) {
        return createApiResponse({}, result.message, 401);
      }

      return createApiResponse(result.data, result.message, 201);
    } catch (error) {
      console.error("Error in POST /api/v1/auth/signin:", error);
      if (
        error instanceof Error &&
        error.message.includes("Validation error")
      ) {
        return createErrorResponse(error.message, 401);
      }
      return createErrorResponse("Internal server error", 500);
    }
  })
);
