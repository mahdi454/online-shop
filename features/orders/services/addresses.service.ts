import { db } from '@/db/drizzle';
import { ShippingAddresses } from '@/db/schema';
import { ApiResponse, ShippingAddress } from '@/shared/types';
import { and, desc, eq } from 'drizzle-orm';

export class AddressesService {
  // Get user's addresses
  async getUserAddresses(userId: string): Promise<ApiResponse<ShippingAddress[]>> {
    try {
      const addresses = await db
        .select()
        .from(ShippingAddresses)
        .where(eq(ShippingAddresses.userId, userId))
        .orderBy(desc(ShippingAddresses.id));

      return {
        success: true,
        data: addresses,
      };
    } catch (error) {
      console.error('Error getting user addresses:', error);
      return {
        success: false,
        error: 'Failed to get addresses',
      };
    }
  }

  // Get address by ID
  async getAddressById(addressId: string): Promise<ApiResponse<ShippingAddress>> {
    try {
      const [address] = await db
        .select()
        .from(ShippingAddresses)
        .where(eq(ShippingAddresses.id, addressId))
        .limit(1);

      if (!address) {
        return {
          success: false,
          error: 'Address not found',
        };
      }

      return {
        success: true,
        data: address,
      };
    } catch (error) {
      console.error('Error getting address:', error);
      return {
        success: false,
        error: 'Failed to get address',
      };
    }
  }

  // Create new address
  async createAddress(addressData: {
    userId: string;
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
    isDefault?: boolean;
  }): Promise<ApiResponse<ShippingAddress>> {
    try {
      // If this is set as default, unset other default addresses
      if (addressData.isDefault) {
        await db
          .update(ShippingAddresses)
          .set({ isDefault: false })
          .where(eq(ShippingAddresses.userId, addressData.userId));
      }

      const [newAddress] = await db
        .insert(ShippingAddresses)
        .values({
          userId: addressData.userId,
          name: addressData.name,
          lastname: addressData.lastname,
          email: addressData.email,
          houseNo: addressData.houseNo,
          adress: addressData.address, // Note: schema uses 'adress' not 'address'
          landmark: addressData.landmark,
          city: addressData.city,
          state: addressData.state,
          pincode: addressData.pincode,
          country: addressData.country,
          isDefault: addressData.isDefault || false,
        })
        .returning();

      return {
        success: true,
        data: newAddress,
        message: 'Address created successfully',
      };
    } catch (error) {
      console.error('Error creating address:', error);
      return {
        success: false,
        error: 'Failed to create address',
      };
    }
  }

  // Update address
  async updateAddress(
    addressId: string,
    updateData: Partial<{
      name: string;
      lastname: string;
      email: string;
      houseNo: string;
      address: string;
      landmark: string;
      city: string;
      state: string;
      pincode: string;
      country: string;
      isDefault: boolean;
    }>
  ): Promise<ApiResponse<ShippingAddress>> {
    try {
      // If this is set as default, unset other default addresses
      if (updateData.isDefault) {
        const [currentAddress] = await db
          .select()
          .from(ShippingAddresses)
          .where(eq(ShippingAddresses.id, addressId))
          .limit(1);

        if (currentAddress) {
          await db
            .update(ShippingAddresses)
            .set({ isDefault: false })
            .where(and(
              eq(ShippingAddresses.userId, currentAddress.userId),
              eq(ShippingAddresses.id, addressId)
            ));
        }
      }

      const updateValues: any = { ...updateData };
      if (updateData.address) {
        updateValues.adress = updateData.address; // Map 'address' to 'adress' for schema
        delete updateValues.address;
      }

      const [updatedAddress] = await db
        .update(ShippingAddresses)
        .set(updateValues)
        .where(eq(ShippingAddresses.id, addressId))
        .returning();

      if (!updatedAddress) {
        return {
          success: false,
          error: 'Address not found',
        };
      }

      return {
        success: true,
        data: updatedAddress,
        message: 'Address updated successfully',
      };
    } catch (error) {
      console.error('Error updating address:', error);
      return {
        success: false,
        error: 'Failed to update address',
      };
    }
  }

  // Delete address
  async deleteAddress(addressId: string): Promise<ApiResponse<null>> {
    try {
      const [deletedAddress] = await db
        .delete(ShippingAddresses)
        .where(eq(ShippingAddresses.id, addressId))
        .returning();

      if (!deletedAddress) {
        return {
          success: false,
          error: 'Address not found',
        };
      }

      return {
        success: true,
        data: null,
        message: 'Address deleted successfully',
      };
    } catch (error) {
      console.error('Error deleting address:', error);
      return {
        success: false,
        error: 'Failed to delete address',
      };
    }
  }

  // Set default address
  async setDefaultAddress(addressId: string, userId: string): Promise<ApiResponse<ShippingAddress>> {
    try {
      // Unset all default addresses for this user
      await db
        .update(ShippingAddresses)
        .set({ isDefault: false })
        .where(eq(ShippingAddresses.userId, userId));

      // Set the specified address as default
      const [updatedAddress] = await db
        .update(ShippingAddresses)
        .set({ isDefault: true })
        .where(and(
          eq(ShippingAddresses.id, addressId),
          eq(ShippingAddresses.userId, userId)
        ))
        .returning();

      if (!updatedAddress) {
        return {
          success: false,
          error: 'Address not found',
        };
      }

      return {
        success: true,
        data: updatedAddress,
        message: 'Default address updated successfully',
      };
    } catch (error) {
      console.error('Error setting default address:', error);
      return {
        success: false,
        error: 'Failed to set default address',
      };
    }
  }
}









