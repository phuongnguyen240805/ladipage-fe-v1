import type { CustomerItem as ApiCustomerItem } from "@liora/api-types";
import type { CustomerItem as FeCustomerItem } from "@/components/customers/dung-chung/types";

function formatCustomerDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return (
    date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) +
    " " +
    date.toLocaleDateString("vi-VN")
  );
}

export function mapApiCustomerToFe(
  customer: ApiCustomerItem & { tags?: string[] }
): FeCustomerItem {
  return {
    id: String(customer.id),
    name: customer.name,
    phone: customer.phone,
    email: customer.email ?? "",
    status: customer.status,
    createdAt: formatCustomerDate(customer.createdAt),
    segment: customer.segment,
    tags: customer.tags ?? [],
  };
}

export function mapApiCustomersToFe(
  customers: (ApiCustomerItem & { tags?: string[] })[]
): FeCustomerItem[] {
  return customers.map(mapApiCustomerToFe);
}