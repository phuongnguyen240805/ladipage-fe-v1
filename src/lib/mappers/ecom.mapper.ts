import type { OrderItem as ApiOrderItem } from "@liora/api-types";
import type { OrderItem as FeOrderItem } from "@/components/sales/dung-chung/types";

function formatOrderDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return (
    date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
    ", " +
    date.toLocaleDateString("vi-VN")
  );
}

export function mapApiOrderToFe(order: ApiOrderItem): FeOrderItem {
  return {
    id: String(order.id),
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerEmail: order.customerEmail,
    productName: order.productName,
    quantity: order.quantity,
    totalPrice: order.totalPrice,
    status: order.status,
    createdAt: formatOrderDate(order.createdAt),
    orderId: order.orderId,
  };
}

export function mapApiOrdersToFe(orders: ApiOrderItem[]): FeOrderItem[] {
  return orders.map(mapApiOrderToFe);
}