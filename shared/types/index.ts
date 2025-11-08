// Shared types for the entire application
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// User types
export interface User {
  id: string;
  username?: string;
  email: string;
  role: 'ADMIN' | 'BASIC';
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Product types
export interface Product {
  id: string;
  productName: string;
  description?: string;
  price: number;
  stockQuantity: number;
  imageURL: string[];
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}
// export function mapDBProductToAPI(db: typeof Products.$inferSelect): Product {
//   return {
//     id: db.id,
//     name: db.name,
//     slug: db.slug,
//     description: db.description ?? undefined,
//     price: db.price.toString(),
//     stockQuantity: db.stockQuantity,
//     images: Array.isArray(db.images) ? db.images : [],

//     categoryId: db.categoryId ?? undefined,
//     createdAt: db.createdAt?.toISOString(),
//       updatedAt: db.updatedAt?.toISOString(),
//   };
// }
// Order types
export interface Order {
  id: string;
  orderDate: Date;
  shippedDate?: Date;
  totalAmount: number;
  paymentMethod?: string;
  status: OrderStatus;
  shippingAddress: ShippingAddress;
  orderItems: OrderItem[];
  userId: string;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  price: number;
  product: Product;
}

export type OrderStatus = 'PENDING' | 'PROCESSING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

// Address types
export interface ShippingAddress {
  id: string;
  name: string;
  lastname?: string;
  email: string;
  houseNo: string;
  address: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault: boolean;
  userId: string;
}

// Cart types
export interface CartItem {
  productId: string;
  quantity: number;
  product: Product;
}

// Admin types
export interface AdminStats {
  totalUsers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  recentOrders: Order[];
  lowStockProducts: Product[];
}
