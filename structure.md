src/
├── app/                    # Routing (Next.js App Router)
│   ├── (admin)/            # Layout admin có sidebar + header
│   └── (full-width-pages)/ # Auth (signin/signup), error pages
├── components/             # UI theo domain nghiệp vụ
│   ├── landing-pages/
│   ├── sales/
│   ├── customers/
│   ├── automation/
│   ├── reports/
│   ├── quan-ly/            # Facebook Ads management
│   └── ui/, form/, common/  # Design system tái sử dụng
├── features/               # Logic có tổ chức hơn
│   ├── auth/               # Facebook auth + Zustand store
│   └── bridge/             # Giao tiếp Chrome extension / Desktop app
├── layout/                 # AppSidebar, AppHeader
├── context/                # Theme, Sidebar
├── hooks/                  # useModal, useGoBack
├── lib/                    # Facebook Graph API client
└── icons/                  # SVG icons (SVGR)

## Kiến trúc routing
mermaid: flowchart ─────────────────────────────────╮
│ flowchart TD                                        │
│     Root[RootLayout] --> Admin["(admin) layout"]    │
│     Root --> FullWidth["(full-width-pages) layout"] │
│                                                     │
│     Admin --> Dashboard["/ — Tổng quan"]            │
│     Admin --> LP["/landing-pages"]                  │
│     Admin --> Sales["/ban-hang"]                    │
│     Admin --> CRM["/khach-hang"]                    │
│     Admin --> Auto["/automation"]                   │
│     Admin --> Report["/bao-cao"]                    │
│     Admin --> AppStore["/kho-ung-dung"]             │
│     Admin --> FB["/facebook-ads/*"]                 │
│                                                     │
│     FullWidth --> SignIn["/signin"]                 │
│     FullWidth --> SignUp["/signup"]     