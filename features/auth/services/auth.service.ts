import { db } from "@/db/drizzle";
import { Users } from "@/db/schema";
import { SignInInput, SignUpInput } from "@/lib/api/validators";
import { ApiResponse } from "@/shared/types";
import { generateRandomString } from "@/shared/utils";
import "dotenv/config";
import { sendVerificationEmail } from "./sendVerificationEmail";

import bcrypt from "bcrypt";
import "dotenv/config";
import { eq } from "drizzle-orm";

export class AuthService {
  // Create a new user (migrated from userAction.ts)
  async createUser(
    userData: SignUpInput
  ): Promise<ApiResponse<{ user: any; emailToken: string }>> {
    try {
      // Check if user already exists
      const existingUser = await db
        .select()
        .from(Users)
        .where(eq(Users.email, userData.email))
        .limit(1);

      if (existingUser.length > 0) {
        return {
          success: false,
          error: "Email already exist.",
          message: "Email already exist.",
        };
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);

      // Generate email verification token
      const emailToken = generateRandomString(32);
      const expiration = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes (matching existing logic)

      // Send verification email
      await sendVerificationEmail(userData, emailToken);

      // Create user
      const [newUser] = await db
        .insert(Users)
        .values({
          username: userData.username,
          email: userData.email,
          password: hashedPassword,
          emailToken,
          emailTokenExpiry: expiration,
          isEmailVerified: false,
          role: "BASIC",
        })
        .returning();

      // Remove password from response
      const { password, ...userWithoutPassword } = newUser;

      return {
        success: true,
        data: {
          user: userWithoutPassword,
          emailToken,
        },
        message: "User created successfully. Please verify your email.",
      };
    } catch (error) {
      console.error("Error creating user:", error);
      return {
        success: false,
        error: "Failed to create user",
        message: "Failed to create user",
      };
    }
  }

  // Verify user email (migrated from userAction.ts)
  async verifyEmail(
    emailToken: string,
    email: string
  ): Promise<ApiResponse<{ user: any }>> {
    try {
      // Find user by token
      const [user] = await db
        .select()
        .from(Users)
        .where(eq(Users.email, email))
        .limit(1);

      // No user found for this token
      if (!user) {
        return {
          success: false,
          error: "Invalid token",
          message: "invalid token, No user found for this token",
        };
      }
      // User exists but already verified
      if (user.isEmailVerified) {
        return {
          success: false,
          error: "already verified",
          message: "Your email is already verified. You can sign in now.",
        };
      }
      // Check expiry
      const exp = Number(user.emailTokenExpiry?.getTime());
      if (Date.now() > exp) {
        return {
          success: false,
          error: "expired",
          message:
            "Your verification link has expired. Please request a new one.",
        };
      }

      // Mark verified
      const [updatedUser] = await db
        .update(Users)
        .set({
          isEmailVerified: true,
          emailToken: null,
          emailTokenExpiry: null,
        })
        .where(eq(Users.emailToken, emailToken))
        .returning();

      const { password, ...userWithoutPassword } = updatedUser;

      return {
        success: true,
        data: { user: userWithoutPassword },
        message: "Your email has been successfully verified.",
      };
    } catch (error) {
      console.error("Error verifying email:", error);
      return {
        success: false,
        error: "server_error",
        message:
          "Something went wrong while verifying your email. Please try again later.",
      };
    }
  }

  async resendVerification(email: string): Promise<ApiResponse<{}>> {
    try {
      const [user] = await db
        .select()
        .from(Users)
        .where(eq(Users.email, email))
        .limit(1);

      if (!user) {
        return {
          success: false,
          message: "No account found with this email.",
        };
      }

      if (user.isEmailVerified) {
        return {
          success: false,
          message: "Your email is already verified. Please sign in.",
        };
      }

      // Generate new token and expiry
      const newToken = generateRandomString(32);
      const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      // Send verification email
      await sendVerificationEmail(user, newToken);

      await db
        .update(Users)
        .set({
          emailToken: newToken,
          emailTokenExpiry: expiry,
        })
        .where(eq(Users.email, email));

      return {
        success: true,
        message: "A new verification link has been sent to your email.",
      };
    } catch (error) {
      console.error("Error resending verification email:", error);
      return {
        success: false,
        message: "Something went wrong while resending verification email.",
      };
    }
  }

  // Authenticate user
  async authenticateUser(
    userData: SignInInput
  ): Promise<ApiResponse<{ user: any }>> {
    try {
      const [user] = await db
        .select()
        .from(Users)
        .where(eq(Users.email, userData.email))
        .limit(1);

      if (!user) {
        return {
          success: false,
          error: "Invalid email or password",
          message: "Invalid email or password",
        };
      }

      if (!user.isEmailVerified) {
        return {
          success: false,
          error: "Please verify your email before signing in",
          message: "Please verify your email before signing in",
        };
      }

      const isPasswordValid = await bcrypt.compare(
        userData.password,
        user.password
      );
      if (!isPasswordValid) {
        return {
          success: false,
          error: "Invalid email or password",
          message: "Invalid email or password",
        };
      }

      const { password: _, ...userWithoutPassword } = user;

      return {
        success: true,
        data: { user: userWithoutPassword },
        message: "Authentication successful",
      };
    } catch (error) {
      console.error("Error authenticating user:", error);
      return {
        success: false,
        error: "Authentication failed",
      };
    }
  }

  // Get user by ID
  async getUserById(userId: string): Promise<ApiResponse<{ user: any }>> {
    try {
      const [user] = await db
        .select()
        .from(Users)
        .where(eq(Users.id, userId))
        .limit(1);

      if (!user) {
        return {
          success: false,
          error: "User not found",
        };
      }

      const { password, ...userWithoutPassword } = user;

      return {
        success: true,
        data: { user: userWithoutPassword },
      };
    } catch (error) {
      console.error("Error getting user:", error);
      return {
        success: false,
        error: "Failed to get user",
      };
    }
  }

  // Update user role (admin only) - migrated from setRole.ts
  async updateUserRole(
    userId: string,
    role: "ADMIN" | "BASIC"
  ): Promise<ApiResponse<{ user: any }>> {
    try {
      const [updatedUser] = await db
        .update(Users)
        .set({ role })
        .where(eq(Users.id, userId))
        .returning();

      if (!updatedUser) {
        return {
          success: false,
          error: "User not found",
        };
      }

      const { password, ...userWithoutPassword } = updatedUser;

      return {
        success: true,
        data: { user: userWithoutPassword },
        message: "User role updated successfully",
      };
    } catch (error) {
      console.error("Error updating user role:", error);
      return {
        success: false,
        error: "Failed to update user role",
      };
    }
  }

  // Set user role by email (migrated from setRole.ts)
  async setUserRoleByEmail(email: string): Promise<ApiResponse<{ user: any }>> {
    try {
      const dbUser = await db
        .select()
        .from(Users)
        .where(eq(Users.email, email));
      if (dbUser.length === 0) {
        return {
          success: false,
          error: "Email already exist.",
        };
      }

      const [user] = await db
        .update(Users)
        .set({ role: "ADMIN" })
        .where(eq(Users.email, email))
        .returning();

      const { password, ...userWithoutPassword } = user;

      return {
        success: true,
        data: { user: userWithoutPassword },
        message: "User role updated successfully",
      };
    } catch (error) {
      console.error("Error setting user role:", error);
      return {
        success: false,
        error: "Failed to set user role",
      };
    }
  }
}
