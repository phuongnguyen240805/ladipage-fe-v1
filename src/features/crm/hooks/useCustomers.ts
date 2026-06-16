import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthQueryEnabled } from "@/features/auth/hooks/useAuthQueryEnabled";
import {
  crmApi,
  type CreateCustomerPayload,
  type CustomerListParams,
} from "@/lib/api/endpoints/crm.api";
import { queryKeys } from "@/lib/api/query-keys";
import { mapApiCustomersToFe } from "@/lib/mappers/crm.mapper";

export function useCustomers(params?: CustomerListParams) {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.crm.customers(params),
    queryFn: async () => {
      const data = await crmApi.listCustomers(params);
      return {
        ...data,
        items: mapApiCustomersToFe(data.items),
      };
    },
    enabled,
  });
}

export function useSegments() {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.crm.segments,
    queryFn: () => crmApi.listSegments(),
    enabled,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCustomerPayload) =>
      crmApi.createCustomer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "customers"] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}