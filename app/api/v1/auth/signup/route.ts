import { AuthService } from "@/features/auth/services/auth.service";
import {
  createApiResponse,
  createErrorResponse,
  withCors,
  withLogging,
} from "@/lib/api/middleware";
import { signUpSchema } from "@/lib/api/validators";
import { NextRequest } from "next/server";

const authService = new AuthService();

// POST /api/v1/auth/signup - Create new user account
export const POST = withLogging(
  withCors(async (request: NextRequest) => {
    try {
      const body = await request.json();

      // Validate request body
      const validatedData = signUpSchema.parse(body);

      const result = await authService.createUser(validatedData);

      if (!result.success) {
        return createApiResponse({}, result.message, 400);
      }

      return createApiResponse(result.data, result.message, 201);
    } catch (error) {
      console.error("Error in POST /api/v1/auth/signup:", error);
      if (
        error instanceof Error &&
        error.message.includes("Validation error")
      ) {
        return createErrorResponse(error.message, 400);
      }
      return createErrorResponse("Internal server error", 500);
    }
  })
);
