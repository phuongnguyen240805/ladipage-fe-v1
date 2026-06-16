import type { OrderItem, PaginatedData, ProductItem } from "@liora/api-types";
import { apiGet, apiPatch, apiPost } from "../api-client";

export interface OrderListParams {
  page?: number;
  pageSize?: number;
  status?: string;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  productName: string;
  quantity: number;
  totalPrice: number;
  paymentMethod?: string;
}

export const ecomApi = {
  listOrders(params?: OrderListParams): Promise<PaginatedData<OrderItem>> {
    return apiGet<PaginatedData<OrderItem>>("/ecom/orders", { params });
  },

  createOrder(payload: CreateOrderPayload): Promise<OrderItem> {
    const quantity = Math.max(1, payload.quantity);
    const unitPrice =
      quantity > 0 ? payload.totalPrice / quantity : payload.totalPrice;

    return apiPost<OrderItem>("/ecom/orders", {
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      customerEmail: payload.customerEmail,
      paymentMethod: payload.paymentMethod,
      items: [
        {
          productName: payload.productName,
          quantity,
          unitPrice,
        },
      ],
    });
  },

  updateOrderStatus(
    orderId: number,
    status: OrderItem["status"]
  ): Promise<OrderItem> {
    return apiPatch<OrderItem>(`/ecom/orders/${orderId}/status`, { status });
  },

  listProducts(params?: {
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedData<ProductItem>> {
    return apiGet<PaginatedData<ProductItem>>("/ecom/products", { params });
  },
};