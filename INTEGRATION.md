# LadiPage FE — Tài liệu tích hợp API

Hướng dẫn các file **config**, **tái sử dụng**, **test API**, **hooks** và **thư viện** được thêm/sử dụng trong giai đoạn tích hợp backend (`sub-plan.md`).

---

## 1. Config & môi trường

| File | Chức năng |
|------|-----------|
| `.env` / `.env.local` | Biến runtime thực tế (không commit secrets). |
| `.env.example` | Mẫu biến: `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_MOCKING`, `NEXT_PUBLIC_AUTH_MODE`, Stripe key. |
| `next.config.ts` | Rewrite `/api/*` → backend; redirect `/settings` → `/facebook-ads/cai-dat`; cấu hình SVG. |
| `middleware.ts` | Bảo vệ route admin, xử lý session cookie. |
| `tsconfig.json` | Alias `@/*` → `src/*`. |
| `package.json` | Scripts `test:api`, `test:api:mock`; dependencies mới (TanStack Query, MSW, Stripe). |
| `pnpm-workspace.yaml` | Monorepo workspace — package `@liora/api-types` local. |

### Biến môi trường quan trọng

```env
NEXT_PUBLIC_API_URL=http://localhost:7002/api   # Base URL backend (có /api)
NEXT_PUBLIC_API_MOCKING=false                   # true = bật MSW mock
NEXT_PUBLIC_AUTH_MODE=legacy                    # legacy | supabase
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...  # Stripe Embedded Checkout
```

---

## 2. Shared types — `packages/@liora/api-types`

Đồng bộ từ `liora-monorepo/libs/ladipage-types`. Dùng chung giữa FE và BE.

| File | Nội dung |
|------|----------|
| `src/response.ts` | `ResOp`, `RESPONSE_SUCCESS_CODE` — format `{ code, message, data }`. |
| `src/auth.ts` | Login, register, captcha payloads. |
| `src/account.ts` | `AccountInfo`, menus, update profile. |
| `src/tenant.ts` | `TenantJwtContext`, `PaginatedData`, `PaginationMeta`. |
| `src/ecom.ts` | `OrderItem`, `ProductItem`, `OrderStatus`. |
| `src/crm.ts` | `CustomerItem`, `SegmentItem`, tags. |
| `src/billing.ts` | `PlanDto`, `BillingUsageDto`, `SubscriptionDto`. |
| `src/billing-ext.ts` | `SubscribeResponseDto`, checkout payload (FE-only bổ sung). |
| `src/settings.ts` | Workspace & integrations DTO. |
| `src/analytics.ts` | `ReportChartDto`, sales/business/customers reports. |
| `src/dashboard.ts` | `DashboardSummaryDto`, `OnboardingDto`. |
| `src/index.ts` | Re-export toàn bộ. |
| `SOURCE.md` | Ghi chú nguồn sync từ monorepo. |

---

## 3. API layer — `src/lib/api/`

| File | Chức năng |
|------|-----------|
| `api-client.ts` | Axios instance: gắn Bearer token, unwrap `ResOp`, retry 401 + refresh. Export `apiGet/Post/Put/Patch`. |
| `query-keys.ts` | Cache keys chuẩn cho TanStack Query (`dashboard.summary`, `billing.usage`, …). |

### Endpoints — `src/lib/api/endpoints/`

| File | API base |
|------|----------|
| `auth.api.ts` | `/auth/login`, `/auth/exchange`, `/auth/register`, captcha. |
| `account.api.ts` | `/account/profile`, menus, permissions, logout. |
| `dashboard.api.ts` | `/dashboard/summary`, `/dashboard/onboarding`. |
| `billing.api.ts` | `/plans`, `/billing/usage`, subscribe, portal, cancel. |
| `ecom.api.ts` | `/ecom/orders` — list, create, patch status. |
| `crm.api.ts` | `/crm/customers`, `/crm/segments`. |
| `analytics.api.ts` | `/analytics/reports/{sales,business,customers,jobs,automation}`. |
| `settings.api.ts` | `/settings/workspace`, `/settings/integrations`. |

---

## 4. Mappers & format — tái sử dụng

| File | Chức năng |
|------|-----------|
| `src/lib/mappers/ecom.mapper.ts` | Chuyển `OrderItem` API → type UI `ban-hang`; format ngày VN; giữ `orderId`. |
| `src/lib/mappers/crm.mapper.ts` | Chuyển `CustomerItem` API → type UI `khach-hang`. |
| `src/lib/format/currency.ts` | `formatVnd()`, `formatChangePercent()` cho báo cáo. |

---

## 5. Providers — `src/providers/`

| File | Chức năng |
|------|-----------|
| `QueryProvider.tsx` | Bọc `QueryClientProvider` (TanStack Query), staleTime 30s. |
| `MswProvider.tsx` | Khởi tạo MSW worker khi `NEXT_PUBLIC_API_MOCKING=true`. |

Đăng ký trong `src/app/layout.tsx`: `ThemeProvider` → `MswProvider` → `QueryProvider` → `AuthProvider`.

---

## 6. MSW mock — `src/mocks/`

Dùng khi backend chưa sẵn sàng hoặc trả 403.

| File | Chức năng |
|------|-----------|
| `data.ts` | Dữ liệu mẫu: dashboard, billing, reports, orders, customers. Helper `resOp()`. |
| `handlers.ts` | MSW route handlers cho tất cả business APIs. |
| `browser.ts` | `setupWorker(...handlers)` cho browser. |

---

## 7. Hooks mới — `src/features/*/hooks/`

### Dashboard
| Hook | File | Mô tả |
|------|------|-------|
| `useDashboardSummary` | `dashboard/hooks/useDashboard.ts` | Query summary KPI. |
| `useDashboardOnboarding` |同上 | Query tiến độ onboarding. |

### Billing
| Hook | File | Mô tả |
|------|------|-------|
| `usePlans` | `billing/hooks/useBilling.ts` | Danh sách gói Free/Pro/Enterprise. |
| `useBillingUsage` |同上 | Pages/domains/credits đã dùng. |
| `useSubscribe` |同上 | Mutation checkout Stripe. |
| `useBillingPortal` |同上 | Mở Stripe Customer Portal. |
| `useCancelSubscription` |同上 | Hủy subscription. |
| `planTierLabel` |同上 | Helper hiển thị tên gói. |

### Ecom (Bán hàng)
| Hook | File | Mô tả |
|------|------|-------|
| `useOrders` | `ecom/hooks/useOrders.ts` | List orders + mapper FE. |
| `useCreateOrder` |同上 | Tạo đơn, invalidate cache. |
| `useUpdateOrderStatus` |同上 | Duyệt/spam — patch status. |
| `findOrderIdByCode` |同上 | Map mã đơn UI → `orderId` BE. |

### CRM (Khách hàng)
| Hook | File | Mô tả |
|------|------|-------|
| `useCustomers` | `crm/hooks/useCustomers.ts` | List khách hàng. |
| `useSegments` |同上 | Phân khúc. |
| `useCreateCustomer` |同上 | Tạo khách hàng mới. |

### Analytics (Báo cáo)
| Hook | File | Mô tả |
|------|------|-------|
| `defaultReportRange` | `analytics/hooks/useReports.ts` | Range mặc định 14 ngày. |
| `useSalesReport` |同上 | Báo cáo bán hàng. |
| `useBusinessReport` |同上 | Báo cáo kinh doanh. |
| `useCustomersReport` |同上 | Báo cáo khách hàng. |

### Settings
| Hook | File | Mô tả |
|------|------|-------|
| `useWorkspaceSettings` | `settings/hooks/useSettings.ts` | GET workspace. |
| `useIntegrationsSettings` |同上 | GET Facebook/Zalo tokens. |
| `useUpdateWorkspace` |同上 | PUT workspace. |
| `useUpdateIntegrations` |同上 | PUT integrations (thay localStorage). |

---

## 8. Components tái sử dụng (mới / cập nhật)

| File | Chức năng |
|------|-----------|
| `src/components/common/ApiState.tsx` | Loading / error / empty state thống nhất. |
| `src/components/billing/UpgradeModal.tsx` | Modal nâng cấp + Stripe Embedded Checkout. |

### Pages đã wire API

| Page | File |
|------|------|
| Tổng quan | `src/app/(admin)/page.tsx` |
| Bán hàng | `src/app/(admin)/ban-hang/page.tsx` |
| Khách hàng | `src/app/(admin)/khach-hang/page.tsx` |
| Báo cáo | `src/app/(admin)/bao-cao/page.tsx` |
| Cài đặt | `src/components/settings/Settings.tsx` |
| Header billing | `src/layout/AppHeader.tsx` |
| Domain limit | `src/components/landing-pages/domains/DomainsConfig.tsx` |

---

## 9. Auth & tenant context (fix `organizationId`)

| File | Chức năng |
|------|-----------|
| `auth/utils/jwt-decode.ts` | `decodeJwtExp`, `decodeJwtTenantContext` — đọc claims từ JWT. |
| `auth/types.ts` | `PlatformSession.tenant: TenantJwtContext`. |
| `auth/stores/auth.store.ts` | Persist tenant; **migrate** session cũ thiếu `tenant` khi rehydrate. |
| `auth/services/platform-auth.service.ts` | Sau login & `initializeFromStore` — backfill tenant từ JWT. |

**Lỗi đã fix:** Session localStorage cũ không có `platform.tenant` → `undefined.organizationId`.  
Giải pháp: migration `migratePlatformTenant()` + optional chaining ở UI.

---

## 10. Test API — `scripts/`

| File | Chức năng |
|------|-----------|
| `scripts/smoke-api.mjs` | Smoke test contract API (health, ResOp, auth, plans, dashboard guard). |
| `npm run test:api` | Chạy smoke against `NEXT_PUBLIC_API_URL`. |
| `npm run test:api:mock` | Smoke với flag mock (ghi chú MSW cần dev server). |

Backend integration test (monorepo): `liora-monorepo/scripts/db/ladipage-tenant-smoke-test.js`.

---

## 11. Thư viện mới (dependencies)

| Package | Phiên bản | Mục đích |
|---------|-----------|----------|
| `@tanstack/react-query` | ^5.x | Data fetching, cache, mutations — thay custom hooks fetch. |
| `msw` | ^2.x | Mock Service Worker — FE dev độc lập khi BE chưa sẵn sàng. |
| `@stripe/react-stripe-js` | ^6.x | Embedded Checkout UI trong `UpgradeModal`. |
| `@stripe/stripe-js` | ^9.x | Load Stripe.js client. |
| `@liora/api-types` | local | Shared TypeScript types (file package). |

### Thư viện có sẵn (dùng trong tích hợp)

| Package | Mục đích |
|---------|----------|
| `axios` | HTTP client qua `api-client.ts`. |
| `zustand` | Auth store + persist localStorage. |
| `jose` | Decode JWT (exp, tenant claims). |
| `@supabase/supabase-js` | Auth mode supabase. |
| `react-apexcharts` / `apexcharts` | Charts báo cáo. |

---

## 12. Chạy nhanh

```bash
# Dev thường (gọi BE thật)
npm run dev

# Dev với mock (không cần BE business APIs)
# .env.local: NEXT_PUBLIC_API_MOCKING=true
npm run dev

# Test API contract
npm run test:api

# Build kiểm tra TypeScript
npm run build
```

---

## 13. Tài liệu liên quan

- `liora-monorepo/sub-plan.md` — kế hoạch FE phases
- `liora-monorepo/workflow.md` — sơ đồ luồng chi tiết
- `packages/@liora/api-types/SOURCE.md` — sync types từ backend

---

*Cập nhật: 2026-06-16*