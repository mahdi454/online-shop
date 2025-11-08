import { AuthService } from "@/features/auth/services/auth.service";
import {
  createApiResponse,
  createErrorResponse,
  withCors,
  withLogging,
} from "@/lib/api/middleware";
import { NextRequest } from "next/server";

const authService = new AuthService();

// POST /api/v1/auth/verify-email - Verify user email
export const POST = withLogging(
  withCors(async (request: NextRequest) => {
    try {
      const body = await request.json();
      const { token, email } = body;

      // If only email provided → resend verification
      if (!token && email) {
        const { message } = await authService.resendVerification(email);
        console.log(message);
        return createApiResponse({}, message, 200);
      }

      // If both token and email → verify email
      if (token && email) {
        const { message, data, success } = await authService.verifyEmail(
          token,
          email
        );

        if (!success && message) {
          let status = 400;
          if (message?.includes("expired")) status = 403;
          else if (message?.includes("already")) status = 409;
          else if (message?.includes("invalid")) status = 400;

          return createErrorResponse(message, status);
        }

        return createApiResponse(data, message, 200);
      }

      // Missing both
      return createErrorResponse(
        "Invalid request: provide either token+email or just email.",
        400
      );
    } catch (error) {
      console.error("Error in POST /api/v1/auth/verify-email:", error);
      return createErrorResponse("Internal server error", 500);
    }
  })
);
