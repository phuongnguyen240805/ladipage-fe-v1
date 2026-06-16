"use client";

import React, { useState } from "react";
import { ApiState } from "@/components/common/ApiState";
import { CustomerItem } from "@/components/customers/dung-chung/types";
import { CustomersSidebar } from "@/components/customers/sidebar/CustomersSidebar";
import { CustomersList } from "@/components/customers/customers/CustomersList";
import { CompanyList } from "@/components/customers/companies/CompanyList";
import { SegmentList } from "@/components/customers/segments/SegmentList";
import { CustomerTags } from "@/components/customers/tags/CustomerTags";
import { CustomerCustomFields } from "@/components/customers/custom-fields/CustomerCustomFields";
import { ErrorLog } from "@/components/customers/error-logs/ErrorLog";
import {
  useCreateCustomer,
  useCustomers,
} from "@/features/crm/hooks/useCustomers";

export default function KhachHangPage() {
  const [activeSubTab, setActiveSubTab] = useState("customers");
  const { data, isLoading, error } = useCustomers();
  const createCustomer = useCreateCustomer();
  const customers = data?.items ?? [];

  const handleAddCustomer = async (
    customerData: Omit<CustomerItem, "id" | "createdAt">
  ) => {
    await createCustomer.mutateAsync({
      name: customerData.name,
      phone: customerData.phone,
      email: customerData.email || undefined,
      status: customerData.status,
    });
  };

  const handleDeleteCustomers = (_ids: string[]) => {
    // Backend delete API not wired in MVP
  };

  const handleUpdateStatus = (_ids: string[], _status: "ACTIVE" | "BLOCKED") => {
    // Backend bulk status update not wired in MVP
  };

  const listProps = {
    customers,
    onAddCustomer: (data: Omit<CustomerItem, "id" | "createdAt">) => {
      void handleAddCustomer(data);
    },
    onDeleteCustomers: handleDeleteCustomers,
    onUpdateStatus: handleUpdateStatus,
  };

  return (
    <div className="flex flex-col lg:flex-row gap-0 -m-4 md:-m-6 h-[calc(100vh-72px)] md:h-[calc(100vh-80px)] overflow-hidden">
      <CustomersSidebar
        activeSubTab={activeSubTab}
        setActiveSubTab={setActiveSubTab}
      />

      <div className="flex-1 flex flex-col h-full bg-[#f8fafc] dark:bg-[#0f1016] overflow-y-auto p-6">
        <ApiState isLoading={isLoading} error={error}>
          {activeSubTab === "customers" ? (
            <CustomersList {...listProps} />
          ) : activeSubTab === "companies" ? (
            <CompanyList />
          ) : activeSubTab === "segments" ? (
            <SegmentList />
          ) : activeSubTab === "tags" ? (
            <CustomerTags />
          ) : activeSubTab === "custom-fields" ? (
            <CustomerCustomFields />
          ) : activeSubTab === "error-logs" ? (
            <ErrorLog />
          ) : (
            <CustomersList {...listProps} />
          )}
        </ApiState>
      </div>
    </div>
  );
}