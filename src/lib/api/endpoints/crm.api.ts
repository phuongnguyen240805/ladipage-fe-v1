import type { CustomerItem, PaginatedData, SegmentItem } from "@liora/api-types";
import { apiGet, apiPost, apiPut } from "../api-client";

export interface CustomerListParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export interface CreateCustomerPayload {
  name: string;
  phone: string;
  email?: string;
  status?: CustomerItem["status"];
}

export const crmApi = {
  listCustomers(
    params?: CustomerListParams
  ): Promise<PaginatedData<CustomerItem>> {
    return apiGet<PaginatedData<CustomerItem>>("/crm/customers", { params });
  },

  createCustomer(payload: CreateCustomerPayload): Promise<CustomerItem> {
    return apiPost<CustomerItem>("/crm/customers", payload);
  },

  updateCustomer(
    id: number,
    payload: Partial<CreateCustomerPayload>
  ): Promise<CustomerItem> {
    return apiPut<CustomerItem>(`/crm/customers/${id}`, payload);
  },

  listSegments(): Promise<SegmentItem[]> {
    return apiGet<SegmentItem[]>("/crm/segments");
  },
};