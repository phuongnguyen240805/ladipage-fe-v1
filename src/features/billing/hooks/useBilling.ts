import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PlanTier, SubscribePayload } from "@liora/api-types";
import { useAuthQueryEnabled } from "@/features/auth/hooks/useAuthQueryEnabled";
import { billingApi } from "@/lib/api/endpoints/billing.api";
import { queryKeys } from "@/lib/api/query-keys";

export function usePlans() {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.billing.plans,
    queryFn: () => billingApi.getPlans(),
    enabled,
  });
}

export function useBillingUsage() {
  const enabled = useAuthQueryEnabled();
  return useQuery({
    queryKey: queryKeys.billing.usage,
    queryFn: () => billingApi.getUsage(),
    enabled,
  });
}

export function useSubscribe() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SubscribePayload) => billingApi.subscribe(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.usage });
      void queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.summary });
    },
  });
}

export function useBillingPortal() {
  return useMutation({
    mutationFn: () => billingApi.getPortalLink(),
    onSuccess: (data) => {
      if (data.portal) window.open(data.portal, "_blank");
    },
  });
}

export function useCancelSubscription() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => billingApi.cancel(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.billing.usage });
    },
  });
}

export function planTierLabel(tier: PlanTier): string {
  const labels: Record<PlanTier, string> = {
    free: "Free",
    pro: "Pro",
    enterprise: "Enterprise",
  };
  return labels[tier] ?? tier;
}