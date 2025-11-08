// Application constants
export const APP_CONFIG = {
  name: 'City Hunter',
  description: 'Platform you can find best perfume in world!',
  version: '1.0.0',
} as const;

// API constants
export const API_ROUTES = {
  // Auth routes
  AUTH: {
    SIGN_IN: '/api/auth/signin',
    SIGN_UP: '/api/auth/signup',
    SIGN_OUT: '/api/auth/signout',
    VERIFY_EMAIL: '/api/auth/verify-email',
    RESET_PASSWORD: '/api/auth/reset-password',
  },
  // User routes
  USERS: {
    BASE: '/api/users',
    PROFILE: '/api/users/profile',
    ADDRESSES: '/api/users/addresses',
  },
  // Product routes
  PRODUCTS: {
    BASE: '/api/products',
    SEARCH: '/api/products/search',
    CATEGORIES: '/api/products/categories',
  },
  // Order routes
  ORDERS: {
    BASE: '/api/orders',
    HISTORY: '/api/orders/history',
  },
  // Admin routes
  ADMIN: {
    BASE: '/api/admin',
    USERS: '/api/admin/users',
    PRODUCTS: '/api/admin/products',
    ORDERS: '/api/admin/orders',
    STATS: '/api/admin/stats',
  },
} as const;

// User roles
export const USER_ROLES = {
  ADMIN: 'ADMIN',
  BASIC: 'BASIC',
} as const;

// Order statuses
export const ORDER_STATUS = {
  PENDING: 'PENDING',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
} as const;

// File upload limits
export const UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  MAX_IMAGES_PER_PRODUCT: 10,
} as const;

// Validation rules
export const VALIDATION = {
  PASSWORD: {
    MIN_LENGTH: 8,
    REQUIRE_UPPERCASE: true,
    REQUIRE_LOWERCASE: true,
    REQUIRE_NUMBERS: true,
    REQUIRE_SPECIAL_CHARS: true,
  },
  USERNAME: {
    MIN_LENGTH: 3,
    MAX_LENGTH: 30,
  },
  PRODUCT: {
    NAME_MAX_LENGTH: 255,
    DESCRIPTION_MAX_LENGTH: 2000,
    PRICE_MIN: 0,
    STOCK_MIN: 0,
  },
} as const;
