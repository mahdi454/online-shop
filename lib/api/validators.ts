import { VALIDATION } from "@/shared/constants";
import { z } from "zod";

// User validation schemas
export const signUpSchema = z.object({
  username: z
    .string()
    .min(
      VALIDATION.USERNAME.MIN_LENGTH,
      `Username must be at least ${VALIDATION.USERNAME.MIN_LENGTH} characters`
    )
    .max(
      VALIDATION.USERNAME.MAX_LENGTH,
      `Username must be at most ${VALIDATION.USERNAME.MAX_LENGTH} characters`
    )
    .optional(),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(
      VALIDATION.PASSWORD.MIN_LENGTH,
      `Password must be at least ${VALIDATION.PASSWORD.MIN_LENGTH} characters`
    )
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(
      /[^A-Za-z0-9]/,
      "Password must contain at least one special character"
    ),
});

export const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  username: z
    .string()
    .min(VALIDATION.USERNAME.MIN_LENGTH)
    .max(VALIDATION.USERNAME.MAX_LENGTH)
    .optional(),
  email: z.string().email().optional(),
});

// Product validation schemas
export const createProductSchema = z.object({
  name: z
    .string()
    .min(1, "Product name is required")
    .max(
      VALIDATION.PRODUCT.NAME_MAX_LENGTH,
      `Product name must be at most ${VALIDATION.PRODUCT.NAME_MAX_LENGTH} characters`
    ),
  description: z
    .string()
    .max(
      VALIDATION.PRODUCT.DESCRIPTION_MAX_LENGTH,
      `Description must be at most ${VALIDATION.PRODUCT.DESCRIPTION_MAX_LENGTH} characters`
    )
    .optional(),
  price: z.number().min(VALIDATION.PRODUCT.PRICE_MIN, "Price must be positive"),
  stockQuantity: z
    .number()
    .min(VALIDATION.PRODUCT.STOCK_MIN, "Stock quantity must be non-negative")
    .int("Stock quantity must be an integer"),
  category: z.string().optional(),
  images: z.array(z.string().url("Invalid image URL")).optional(),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
  search: z.string().optional(),
  category: z.string().optional(),
  sortBy: z.enum(["name", "price", "createdAt"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
});

// Order validation schemas
export const createOrderSchema = z.object({
  shippingAddressId: z.string().uuid("Invalid address ID"),
  paymentMethod: z.string().min(1, "Payment method is required"),
  items: z
    .array(
      z.object({
        productId: z.string().uuid("Invalid product ID"),
        quantity: z
          .number()
          .min(1, "Quantity must be at least 1")
          .int("Quantity must be an integer"),
      })
    )
    .min(1, "At least one item is required"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "PROCESSING",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
});

// Address validation schemas
export const createAddressSchema = z.object({
  name: z.string().min(1, "Name is required"),
  lastname: z.string().optional(),
  email: z.string().email("Invalid email address"),
  houseNo: z.string().min(1, "House number is required"),
  address: z.string().min(1, "Address is required"),
  landmark: z.string().optional(),
  city: z.string().min(1, "City is required"),
  state: z.string().min(1, "State is required"),
  pincode: z.string().min(1, "Pincode is required"),
  country: z.string().min(1, "Country is required"),
  isDefault: z.boolean().optional(),
});

export const updateAddressSchema = createAddressSchema.partial();

// Cart validation schemas
export const addToCartSchema = z.object({
  productId: z.string().uuid("Invalid product ID"),
  quantity: z
    .number()
    .min(1, "Quantity must be at least 1")
    .int("Quantity must be an integer"),
});

export const updateCartItemSchema = z.object({
  quantity: z
    .number()
    .min(1, "Quantity must be at least 1")
    .int("Quantity must be an integer"),
});

// Admin validation schemas
export const adminUserUpdateSchema = z.object({
  role: z.enum(["ADMIN", "BASIC"]).optional(),
  isVerified: z.boolean().optional(),
});

export const adminStatsQuerySchema = z.object({
  period: z.enum(["day", "week", "month", "year"]).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// Generic validation helper
export function validateRequest<T>(schema: z.ZodSchema<T>, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessage = error.errors
        .map((err) => `${err.path.join(".")}: ${err.message}`)
        .join(", ");
      throw new Error(`Validation error: ${errorMessage}`);
    }
    throw error;
  }
}

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type SignInInput = z.infer<typeof signInSchema>;
