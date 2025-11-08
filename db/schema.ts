import { sql } from "drizzle-orm";
import {
    boolean,
    decimal,
    index,
    integer,
    jsonb,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uuid,
    varchar
} from "drizzle-orm/pg-core";

// ==================== ENUMS ====================

export const UserRole = pgEnum("user_role", ["ADMIN", "BASIC", "MODERATOR"]);
export const UserStatus = pgEnum("user_status", ["ACTIVE", "INACTIVE", "SUSPENDED", "PENDING_VERIFICATION"]);
export const OrderStatus = pgEnum("order_status", ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"]);
export const PaymentStatus = pgEnum("payment_status", ["PENDING", "PAID", "FAILED", "REFUNDED", "PARTIALLY_REFUNDED"]);
export const PaymentMethod = pgEnum("payment_method", ["CREDIT_CARD", "DEBIT_CARD", "PAYPAL", "STRIPE", "CASH_ON_DELIVERY", "BANK_TRANSFER"]);
export const ProductStatus = pgEnum("product_status", ["ACTIVE", "INACTIVE", "DRAFT", "OUT_OF_STOCK", "DISCONTINUED"]);
export const CategoryStatus = pgEnum("category_status", ["ACTIVE", "INACTIVE"]);

// ==================== USERS TABLE ====================

export const Users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 50 }).unique(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  password: text("password").notNull(),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  phone: varchar("phone", { length: 20 }),
  avatar: text("avatar"),

  // Email verification
  emailToken: text("email_token"),
  emailTokenExpiry: timestamp("email_token_expiry"),
  isEmailVerified: boolean("is_email_verified").notNull().default(false),

  // Password reset
  passwordResetToken: text("password_reset_token"),
  passwordResetExpiry: timestamp("password_reset_expiry"),

  // User management
  role: UserRole("role").notNull().default("BASIC"),
  status: UserStatus("status").notNull().default("PENDING_VERIFICATION"),

  // Timestamps
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  emailIdx: index("users_email_idx").on(table.email),
  usernameIdx: index("users_username_idx").on(table.username),
  roleIdx: index("users_role_idx").on(table.role),
  statusIdx: index("users_status_idx").on(table.status),
}));

// ==================== CATEGORIES TABLE ====================

export const Categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  slug: varchar("slug", { length: 100 }).unique().notNull(),
  description: text("description"),
  image: text("image"),
  parentId: uuid("parent_id").references(() => Categories.id, {
    onDelete: "set null",
  }),
  status: CategoryStatus("status").notNull().default("ACTIVE"),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  slugIdx: index("categories_slug_idx").on(table.slug),
  parentIdx: index("categories_parent_idx").on(table.parentId),
  statusIdx: index("categories_status_idx").on(table.status),
}));



// ==================== PRODUCTS TABLE ====================

export const Products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 255 }).unique().notNull(),
  description: text("description"),
  shortDescription: text("short_description"),

  // Pricing
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  compareAtPrice: decimal("compare_at_price", { precision: 10, scale: 2 }),
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }),

  // Inventory
  sku: varchar("sku", { length: 100 }).unique(),
  barcode: varchar("barcode", { length: 100 }),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  lowStockThreshold: integer("low_stock_threshold").default(5),
  trackQuantity: boolean("track_quantity").notNull().default(true),
  allowBackorder: boolean("allow_backorder").notNull().default(false),

  // Product details
  weight: decimal("weight", { precision: 8, scale: 2 }),
  dimensions: jsonb("dimensions"), // {length, width, height, unit}
  categoryId: uuid("category_id").references(() => Categories.id, {
    onDelete: "set null",
  }),

  // Media
  images: jsonb("images").notNull().default(sql`'[]'::jsonb`), // Array of image objects
  featuredImage: text("featured_image"),

  // SEO
  metaTitle: varchar("meta_title", { length: 255 }),
  metaDescription: text("meta_description"),

  // Status and visibility
  status: ProductStatus("status").notNull().default("DRAFT"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isDigital: boolean("is_digital").notNull().default(false),

  // Timestamps
  publishedAt: timestamp("published_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  slugIdx: index("products_slug_idx").on(table.slug),
  skuIdx: index("products_sku_idx").on(table.sku),
  categoryIdx: index("products_category_idx").on(table.categoryId),
  statusIdx: index("products_status_idx").on(table.status),
  featuredIdx: index("products_featured_idx").on(table.isFeatured),
  priceIdx: index("products_price_idx").on(table.price),
}));

// ==================== PRODUCT VARIANTS TABLE ====================

export const ProductVariants = pgTable("product_variants", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => Products.id, {
    onDelete: "cascade",
  }),
  name: varchar("name", { length: 255 }).notNull(),
  sku: varchar("sku", { length: 100 }).unique(),
  price: decimal("price", { precision: 10, scale: 2 }),
  compareAtPrice: decimal("compare_at_price", { precision: 10, scale: 2 }),
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }),
  stockQuantity: integer("stock_quantity").notNull().default(0),
  weight: decimal("weight", { precision: 8, scale: 2 }),
  image: text("image"),
  attributes: jsonb("attributes").notNull().default(sql`'{}'::jsonb`), // {color: "red", size: "L"}
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  productIdx: index("product_variants_product_idx").on(table.productId),
  skuIdx: index("product_variants_sku_idx").on(table.sku),
}));

// ==================== SHIPPING ADDRESSES TABLE ====================

export const ShippingAddresses = pgTable("shipping_addresses", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => Users.id, {
    onDelete: "cascade",
  }),

  // Address details
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }),
  company: varchar("company", { length: 100 }),
  address1: text("address1").notNull(),
  address2: text("address2"),
  city: varchar("city", { length: 100 }).notNull(),
  state: varchar("state", { length: 100 }).notNull(),
  postalCode: varchar("postal_code", { length: 20 }).notNull(),
  country: varchar("country", { length: 100 }).notNull(),
  phone: varchar("phone", { length: 20 }),

  // Address metadata
  isDefault: boolean("is_default").notNull().default(false),
  addressType: varchar("address_type", { length: 20 }).default("home"), // home, work, other

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("shipping_addresses_user_idx").on(table.userId),
  defaultIdx: index("shipping_addresses_default_idx").on(table.isDefault),
}));

// ==================== ORDERS TABLE ====================

export const Orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderNumber: varchar("order_number", { length: 50 }).unique().notNull(),
  userId: uuid("user_id").notNull().references(() => Users.id, {
    onDelete: "restrict",
  }),

  // Order details
  status: OrderStatus("status").notNull().default("PENDING"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).default("0.00"),
  shippingAmount: decimal("shipping_amount", { precision: 10, scale: 2 }).default("0.00"),
  discountAmount: decimal("discount_amount", { precision: 10, scale: 2 }).default("0.00"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),

  // Shipping
  shippingAddressId: uuid("shipping_address_id").notNull().references(() => ShippingAddresses.id, {
    onDelete: "restrict",
  }),
  shippingMethod: varchar("shipping_method", { length: 100 }),
  trackingNumber: varchar("tracking_number", { length: 100 }),

  // Payment
  paymentStatus: PaymentStatus("payment_status").notNull().default("PENDING"),
  paymentMethod: PaymentMethod("payment_method"),
  paymentReference: varchar("payment_reference", { length: 255 }),

  // Timestamps
  orderDate: timestamp("order_date").defaultNow().notNull(),
  shippedDate: timestamp("shipped_date"),
  deliveredDate: timestamp("delivered_date"),
  cancelledDate: timestamp("cancelled_date"),

  // Notes
  notes: text("notes"),
  customerNotes: text("customer_notes"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  orderNumberIdx: index("orders_order_number_idx").on(table.orderNumber),
  userIdx: index("orders_user_idx").on(table.userId),
  statusIdx: index("orders_status_idx").on(table.status),
  paymentStatusIdx: index("orders_payment_status_idx").on(table.paymentStatus),
  orderDateIdx: index("orders_order_date_idx").on(table.orderDate),
}));

// ==================== ORDER ITEMS TABLE ====================

export const OrderItems = pgTable("order_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => Orders.id, {
    onDelete: "cascade",
  }),
  productId: uuid("product_id").notNull().references(() => Products.id, {
    onDelete: "restrict",
  }),
  variantId: uuid("variant_id").references(() => ProductVariants.id, {
    onDelete: "set null",
  }),

  // Item details
  productName: varchar("product_name", { length: 255 }).notNull(),
  productSku: varchar("product_sku", { length: 100 }),
  variantName: varchar("variant_name", { length: 255 }),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),

  // Product snapshot (in case product is deleted/modified)
  productSnapshot: jsonb("product_snapshot").notNull().default(sql`'{}'::jsonb`),

  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  orderIdx: index("order_items_order_idx").on(table.orderId),
  productIdx: index("order_items_product_idx").on(table.productId),
}));

// ==================== CART ITEMS TABLE ====================

export const CartItems = pgTable("cart_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => Users.id, {
    onDelete: "cascade",
  }),
  productId: uuid("product_id").notNull().references(() => Products.id, {
    onDelete: "cascade",
  }),
  variantId: uuid("variant_id").references(() => ProductVariants.id, {
    onDelete: "set null",
  }),
  quantity: integer("quantity").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("cart_items_user_idx").on(table.userId),
  productIdx: index("cart_items_product_idx").on(table.productId),
  userProductIdx: index("cart_items_user_product_idx").on(table.userId, table.productId),
}));

// ==================== WISHLIST ITEMS TABLE ====================

export const WishlistItems = pgTable("wishlist_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => Users.id, {
    onDelete: "cascade",
  }),
  productId: uuid("product_id").notNull().references(() => Products.id, {
    onDelete: "cascade",
  }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("wishlist_items_user_idx").on(table.userId),
  productIdx: index("wishlist_items_product_idx").on(table.productId),
  userProductIdx: index("wishlist_items_user_product_idx").on(table.userId, table.productId),
}));

// ==================== COUPONS TABLE ====================

export const Coupons = pgTable("coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 50 }).unique().notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),

  // Discount details
  discountType: varchar("discount_type", { length: 20 }).notNull(), // percentage, fixed_amount
  discountValue: decimal("discount_value", { precision: 10, scale: 2 }).notNull(),
  minimumAmount: decimal("minimum_amount", { precision: 10, scale: 2 }),
  maximumDiscount: decimal("maximum_discount", { precision: 10, scale: 2 }),

  // Usage limits
  usageLimit: integer("usage_limit"),
  usageCount: integer("usage_count").notNull().default(0),
  usageLimitPerUser: integer("usage_limit_per_user").default(1),

  // Validity
  validFrom: timestamp("valid_from").notNull(),
  validUntil: timestamp("valid_until").notNull(),
  isActive: boolean("is_active").notNull().default(true),

  // Applicable products/categories
  applicableProducts: jsonb("applicable_products").default(sql`'[]'::jsonb`),
  applicableCategories: jsonb("applicable_categories").default(sql`'[]'::jsonb`),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  codeIdx: index("coupons_code_idx").on(table.code),
  validIdx: index("coupons_valid_idx").on(table.validFrom, table.validUntil),
  activeIdx: index("coupons_active_idx").on(table.isActive),
}));

// ==================== ORDER COUPONS TABLE ====================

export const OrderCoupons = pgTable("order_coupons", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => Orders.id, {
    onDelete: "cascade",
  }),
  couponId: uuid("coupon_id").notNull().references(() => Coupons.id, {
    onDelete: "restrict",
  }),
  discountAmount: decimal("discount_amount", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  orderIdx: index("order_coupons_order_idx").on(table.orderId),
  couponIdx: index("order_coupons_coupon_idx").on(table.couponId),
}));

// ==================== REVIEWS TABLE ====================

export const Reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").notNull().references(() => Users.id, {
    onDelete: "cascade",
  }),
  productId: uuid("product_id").notNull().references(() => Products.id, {
    onDelete: "cascade",
  }),
  orderId: uuid("order_id").references(() => Orders.id, {
    onDelete: "set null",
  }),

  rating: integer("rating").notNull(), // 1-5
  title: varchar("title", { length: 255 }),
  comment: text("comment"),
  isVerified: boolean("is_verified").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(true),

  // Helpful votes
  helpfulVotes: integer("helpful_votes").notNull().default(0),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  userIdx: index("reviews_user_idx").on(table.userId),
  productIdx: index("reviews_product_idx").on(table.productId),
  ratingIdx: index("reviews_rating_idx").on(table.rating),
  publishedIdx: index("reviews_published_idx").on(table.isPublished),
}));

// ==================== EXPORT TYPES ====================

export type User = typeof Users.$inferSelect;
export type NewUser = typeof Users.$inferInsert;
export type Category = typeof Categories.$inferSelect;
export type NewCategory = typeof Categories.$inferInsert;
export type Product = typeof Products.$inferSelect;
export type NewProduct = typeof Products.$inferInsert;
export type ProductVariant = typeof ProductVariants.$inferSelect;
export type NewProductVariant = typeof ProductVariants.$inferInsert;
export type ShippingAddress = typeof ShippingAddresses.$inferSelect;
export type NewShippingAddress = typeof ShippingAddresses.$inferInsert;
export type Order = typeof Orders.$inferSelect;
export type NewOrder = typeof Orders.$inferInsert;
export type OrderItem = typeof OrderItems.$inferSelect;
export type NewOrderItem = typeof OrderItems.$inferInsert;
export type CartItem = typeof CartItems.$inferSelect;
export type NewCartItem = typeof CartItems.$inferInsert;
export type WishlistItem = typeof WishlistItems.$inferSelect;
export type NewWishlistItem = typeof WishlistItems.$inferInsert;
export type Coupon = typeof Coupons.$inferSelect;
export type NewCoupon = typeof Coupons.$inferInsert;
export type Review = typeof Reviews.$inferSelect;
export type NewReview = typeof Reviews.$inferInsert;
