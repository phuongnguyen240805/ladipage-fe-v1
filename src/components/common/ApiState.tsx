"use client";

import React from "react";
import { toApiUserMessage } from "@/features/auth/utils/auth-error-messages";

interface ApiStateProps {
  isLoading?: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  children: React.ReactNode;
  className?: string;
}

export function ApiState({
  isLoading,
  error,
  isEmpty,
  emptyMessage = "Không có dữ liệu",
  children,
  className = "",
}: ApiStateProps) {
  if (isLoading) {
    return (
      <div
        className={`flex flex-col items-center justify-center py-16 text-sm text-slate-400 dark:text-slate-500 ${className}`}
      >
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
        <span>Đang tải dữ liệu...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`flex flex-col items-center justify-center py-16 text-center px-4 ${className}`}
      >
        <span className="text-sm font-semibold text-red-600 dark:text-red-400 mb-1">
          Không thể tải dữ liệu
        </span>
        <span className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
          {toApiUserMessage(error)}
        </span>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div
        className={`flex flex-col items-center justify-center py-16 text-sm text-slate-400 dark:text-slate-500 ${className}`}
      >
        {emptyMessage}
      </div>
    );
  }

  return <>{children}</>;
}