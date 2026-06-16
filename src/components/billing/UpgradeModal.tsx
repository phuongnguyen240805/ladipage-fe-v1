"use client";

import React, { useMemo, useState } from "react";
import type { PlanDto, PlanTier } from "@liora/api-types";
import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
} from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { ApiState } from "@/components/common/ApiState";
import {
  planTierLabel,
  useBillingPortal,
  usePlans,
  useSubscribe,
} from "@/features/billing/hooks/useBilling";

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

export function UpgradeModal({ isOpen, onClose }: UpgradeModalProps) {
  const { data: plans, isLoading, error } = usePlans();
  const subscribe = useSubscribe();
  const portal = useBillingPortal();
  const [selectedTier, setSelectedTier] = useState<PlanTier>("pro");
  const [clientSecret, setClientSecret] = useState<string | null>(null);

  const selectedPlan = useMemo(
    () => plans?.find((p) => p.id === selectedTier),
    [plans, selectedTier]
  );

  if (!isOpen) return null;

  const handleSubscribe = async (plan: PlanDto) => {
    const priceId = plan.priceIds.monthly ?? plan.priceIds.yearly;
    if (!priceId) return;
    const result = await subscribe.mutateAsync({ priceId });
    if (result.clientSecret && stripePromise) {
      setClientSecret(result.clientSecret);
    }
  };

  return (
    <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden
      />
      <div className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-200 dark:border-gray-800 p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-800 dark:text-white">
            Nâng cấp gói
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        {clientSecret && stripePromise ? (
          <EmbeddedCheckoutProvider
            stripe={stripePromise}
            options={{ clientSecret }}
          >
            <EmbeddedCheckout />
          </EmbeddedCheckoutProvider>
        ) : (
          <ApiState isLoading={isLoading} error={error}>
            <div className="space-y-3">
              {(plans ?? []).map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedTier(plan.id)}
                  className={`w-full text-left p-4 rounded-xl border transition cursor-pointer ${
                    selectedTier === plan.id
                      ? "border-blue-600 bg-blue-50/50 dark:bg-blue-950/20"
                      : "border-gray-200 dark:border-gray-800 hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-white">
                      {planTierLabel(plan.id)}
                    </span>
                    {plan.id !== "free" && (
                      <span className="text-xs text-blue-600 font-semibold">
                        {plan.limits.domains} tên miền · {plan.limits.pages} pages
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-xs text-slate-500 mt-1">{plan.description}</p>
                  )}
                </button>
              ))}

              <div className="flex gap-2 pt-2">
                <button
                  disabled={
                    !selectedPlan ||
                    selectedPlan.id === "free" ||
                    subscribe.isPending
                  }
                  onClick={() => selectedPlan && void handleSubscribe(selectedPlan)}
                  className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold rounded-lg cursor-pointer"
                >
                  {subscribe.isPending ? "Đang xử lý..." : "Thanh toán ngay"}
                </button>
                <button
                  onClick={() => portal.mutate()}
                  disabled={portal.isPending}
                  className="px-4 py-2.5 border border-gray-200 dark:border-gray-700 text-sm font-semibold rounded-lg cursor-pointer"
                >
                  Portal
                </button>
              </div>

              {/* {!stripePromise && (
                <p className="text-[11px] text-amber-600 text-center">
                  Thiếu NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY — checkout UI chỉ hiển thị khi cấu hình Stripe.
                </p>
              )} */}
            </div>
          </ApiState>
        )}
      </div>
    </div>
  );
}