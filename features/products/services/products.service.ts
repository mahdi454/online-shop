import { db } from '@/db/drizzle';
import { Product, Products } from '@/db/schema';
import { CreateProductInput } from '@/lib/api/validators';
import { ApiResponse, PaginatedResponse } from '@/shared/types';
import { validatePaginationParams } from '@/shared/utils';
import { and, asc, count, desc, eq, gte, like, lte, or } from 'drizzle-orm';




export class ProductsService {
  // Get all products with pagination and filters
  async getProducts(params: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    minPrice?: number;
    maxPrice?: number;
  }): Promise<ApiResponse<PaginatedResponse<Product>>> {
    try {
      const { page, limit } = validatePaginationParams(params.page, params.limit);
      const offset = (page - 1) * limit;

      // Build where conditions
      const whereConditions = [];

      if (params.search) {
        whereConditions.push(
          or(
            like(Products.name, `%${params.search}%`),
            like(Products.description, `%${params.search}%`)
          )
        );
      }

      if (params.category) {
        whereConditions.push(eq(Products.category, params.category));
      }

      if (params.minPrice !== undefined) {
        whereConditions.push(gte(Products.price, params.minPrice));
      }

      if (params.maxPrice !== undefined) {
        whereConditions.push(lte(Products.price, params.maxPrice));
      }

      const whereClause = whereConditions.length > 0 ? and(...whereConditions) : undefined;

      // Get total count
      const [totalResult] = await db
        .select({ count: count() })
        .from(Products)
        .where(whereClause);

      const total = totalResult.count;

      // Build order by clause
      let orderBy;
      switch (params.sortBy) {
        case 'name':
          orderBy = params.sortOrder === 'desc' ? desc(Products.productName) : asc(Products.productName);
          break;
        case 'price':
          orderBy = params.sortOrder === 'desc' ? desc(Products.price) : asc(Products.price);
          break;
        case 'createdAt':
        default:
          orderBy = params.sortOrder === 'desc' ? desc(Products.createdAt) : asc(Products.createdAt);
          break;
      }

      // Get products
      const products = await db
        .select()
        .from(Products)
        .where(whereClause)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset);

      return {
        success: true,
        data: {
          data: products,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
      };
    } catch (error) {
      console.error('Error getting products:', error);
      return {
        success: false,
        error: 'Failed to get products',
      };
    }
  }

  // Get product by ID
  async getProductById(productId: string): Promise<ApiResponse<Product>> {
    try {
      const [product] = await db
        .select()
        .from(Products)
        .where(eq(Products.id, productId))
        .limit(1);

      if (!product) {
        return {
          success: false,
          error: 'Product not found',
        };
      }

      return {
        success: true,
        data: product,
      };
    } catch (error) {
      console.error('Error getting product:', error);
      return {
        success: false,
        error: 'Failed to get product',
      };
    }
  }

  // Create new product
  async createProduct(productData: CreateProductInput): Promise<ApiResponse<Product>> {
    try {

       const dbData = {
      name: productData.name,
      slug: productData.name.toLowerCase().replace(/ /g, '-'),
      price: productData.price.toString(),
      stockQuantity: productData.stockQuantity,
      description: productData.description,
      categoryId: productData.category,
      images: productData.images || [],
    };
      const [newProduct] = await db
        .insert(Products)
        .values(dbData)
        .returning();

      return {
        success: true,
        data: newProduct,
        message: 'Product created successfully',
      };
    } catch (error) {
      console.error('Error creating product:', error);
      return {
        success: false,
        error: 'Failed to create product',
      };
    }
  }

  // Update product
  async updateProduct(
    productId: string,
    updateData: Partial<{
      productName: string;
      description: string;
      price: number;
      stockQuantity: number;
      imageURL: string[];
      category: string;
    }>
  ): Promise<ApiResponse<Product>> {
    try {
      const [updatedProduct] = await db
        .update(Products)
        .set(updateData)
        .where(eq(Products.id, productId))
        .returning();

      if (!updatedProduct) {
        return {
          success: false,
          error: 'Product not found',
        };
      }

      return {
        success: true,
        data: updatedProduct,
        message: 'Product updated successfully',
      };
    } catch (error) {
      console.error('Error updating product:', error);
      return {
        success: false,
        error: 'Failed to update product',
      };
    }
  }

  // Delete product
  async deleteProduct(productId: string): Promise<ApiResponse<null>> {
    try {
      const [deletedProduct] = await db
        .delete(Products)
        .where(eq(Products.id, productId))
        .returning();

      if (!deletedProduct) {
        return {
          success: false,
          error: 'Product not found',
        };
      }

      return {
        success: true,
        data: null,
        message: 'Product deleted successfully',
      };
    } catch (error) {
      console.error('Error deleting product:', error);
      return {
        success: false,
        error: 'Failed to delete product',
      };
    }
  }

  // Get product categories
  async getCategories(): Promise<ApiResponse<string[]>> {
    try {
      const categories = await db
        .selectDistinct({ category: Products.category })
        .from(Products)
        .where(eq(Products.category, Products.category));

      const categoryList = categories
        .map(cat => cat.category)
        .filter(Boolean) as string[];

      return {
        success: true,
        data: categoryList,
      };
    } catch (error) {
      console.error('Error getting categories:', error);
      return {
        success: false,
        error: 'Failed to get categories',
      };
    }
  }

  // Get low stock products
  async getLowStockProducts(threshold: number = 10): Promise<ApiResponse<Product[]>> {
    try {
      const products = await db
        .select()
        .from(Products)
        .where(lte(Products.stockQuantity, threshold))
        .orderBy(asc(Products.stockQuantity));

      return {
        success: true,
        data: products,
      };
    } catch (error) {
      console.error('Error getting low stock products:', error);
      return {
        success: false,
        error: 'Failed to get low stock products',
      };
    }
  }

  // Update product stock
  async updateStock(productId: string, quantity: number): Promise<ApiResponse<Product>> {
    try {
      const [updatedProduct] = await db
        .update(Products)
        .set({ stockQuantity: quantity })
        .where(eq(Products.id, productId))
        .returning();

      if (!updatedProduct) {
        return {
          success: false,
          error: 'Product not found',
        };
      }

      return {
        success: true,
        data: updatedProduct,
        message: 'Stock updated successfully',
      };
    } catch (error) {
      console.error('Error updating stock:', error);
      return {
        success: false,
        error: 'Failed to update stock',
      };
    }
  }
}
