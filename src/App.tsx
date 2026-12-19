import React, { useEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigationType } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Navbar from "./components/layout/Navbar";
import StorefrontSidebar from "./components/layout/StorefrontSidebar";
import Footer from "./components/layout/Footer";
import { CartDrawer } from "./components/cart/CartDrawer";
import { ToastContainer } from "./components/common/Toast";
import { CustomCursor } from "./components/common/CustomCursor";
import { ProtectedRoute } from "./components/common/ProtectedRoute";
import { pageVariants } from "./lib/animations";
import { useAuthStore } from "./store/authStore";
import { useDataStore } from "./store/dataStore";
import { useProducts } from "./hooks/useProducts";
import { slugify } from "./lib/utils";
import { supabase, isSupabaseConfigured } from "./lib/supabase";
import type { Order, OrderItem, User, Commission as CommissionRecord, WithdrawalRequest } from "./types";

// Recover automatically when a tab holds an outdated Vite chunk URL after deployment.
const lazyWithChunkRecovery = <T extends React.ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) =>
  React.lazy(async () => {
    try {
      const module = await importer();
      sessionStorage.removeItem("rts-chunk-reload-attempted");
      return module;
    } catch (error) {
      const alreadyRetried = sessionStorage.getItem("rts-chunk-reload-attempted");
      if (!alreadyRetried) {
        sessionStorage.setItem("rts-chunk-reload-attempted", "1");
        window.location.reload();
        return new Promise<{ default: T }>(() => undefined);
      }
      throw error;
    }
  });

const Home = lazyWithChunkRecovery(() => import("./pages/Home"));
const Category = lazyWithChunkRecovery(() => import("./pages/Category"));
const ProductDetail = lazyWithChunkRecovery(() => import("./pages/ProductDetail"));
const Cart = lazyWithChunkRecovery(() => import("./pages/Cart"));
const Checkout = lazyWithChunkRecovery(() => import("./pages/Checkout"));
const OrderConfirmation = lazyWithChunkRecovery(() => import("./pages/OrderConfirmation"));
const TrackOrder = lazyWithChunkRecovery(() => import("./pages/TrackOrder"));
const Search = lazyWithChunkRecovery(() => import("./pages/Search"));
const About = lazyWithChunkRecovery(() => import("./pages/About"));
const Contact = lazyWithChunkRecovery(() => import("./pages/Contact"));
const NotFound = lazyWithChunkRecovery(() => import("./pages/NotFound"));
const AgentApply = lazyWithChunkRecovery(() => import("./pages/AgentApply"));
const ChatPage = lazyWithChunkRecovery(() => import("./pages/ChatPage"));

const Login = lazyWithChunkRecovery(() => import("./pages/auth/Login"));
const ForgotPassword = lazyWithChunkRecovery(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazyWithChunkRecovery(() => import("./pages/auth/ResetPassword"));
const LegalPage = lazyWithChunkRecovery(() => import("./pages/LegalPage"));
const Signup = lazyWithChunkRecovery(() => import("./pages/auth/Signup"));
const PendingApproval = lazyWithChunkRecovery(() => import("./pages/auth/PendingApproval"));

const AccountDashboard = lazyWithChunkRecovery(() => import("./pages/account/Dashboard"));
const AccountOrders = lazyWithChunkRecovery(() => import("./pages/account/Orders"));
const AccountOrderDetail = lazyWithChunkRecovery(() => import("./pages/account/OrderDetail"));
const AccountProfile = lazyWithChunkRecovery(() => import("./pages/account/Profile"));
const AccountAddresses = lazyWithChunkRecovery(() => import("./pages/account/Addresses"));
const AccountWishlist = lazyWithChunkRecovery(() => import("./pages/account/Wishlist"));

const TeamLogin = lazyWithChunkRecovery(() => import("./pages/team/TeamLogin"));
const TeamDashboard = lazyWithChunkRecovery(() => import("./pages/team/TeamDashboard"));
const MyReferrals = lazyWithChunkRecovery(() => import("./pages/team/MyReferrals"));
const Commission = lazyWithChunkRecovery(() => import("./pages/team/Commission"));
const Withdrawal = lazyWithChunkRecovery(() => import("./pages/team/Withdrawal"));
const TeamProfile = lazyWithChunkRecovery(() => import("./pages/team/TeamProfile"));

const AdminLogin = lazyWithChunkRecovery(() => import("./pages/admin/AdminLogin"));
const AdminDashboard = lazyWithChunkRecovery(() => import("./pages/admin/AdminDashboard"));
const AdminProducts = lazyWithChunkRecovery(() => import("./pages/admin/Products"));
const AdminProductForm = lazyWithChunkRecovery(() => import("./pages/admin/ProductForm"));
const AdminCategories = lazyWithChunkRecovery(() => import("./pages/admin/Categories"));
const AdminOrders = lazyWithChunkRecovery(() => import("./pages/admin/Orders"));
const AdminOrderDetail = lazyWithChunkRecovery(() => import("./pages/admin/OrderDetail"));
const AdminCustomers = lazyWithChunkRecovery(() => import("./pages/admin/Customers"));
const AdminDiscounts = lazyWithChunkRecovery(() => import("./pages/admin/Discounts"));
const AdminTeamMembers = lazyWithChunkRecovery(() => import("./pages/admin/TeamMembers"));
const AdminCommissions = lazyWithChunkRecovery(() => import("./pages/admin/Commissions"));
const AdminWithdrawals = lazyWithChunkRecovery(() => import("./pages/admin/Withdrawals"));
const AdminDeliveryRates = lazyWithChunkRecovery(() => import("./pages/admin/DeliveryRates"));
const AdminBanners = lazyWithChunkRecovery(() => import("./pages/admin/Banners"));
const AdminReports = lazyWithChunkRecovery(() => import("./pages/admin/Reports"));
const AdminSiteSettings = lazyWithChunkRecovery(() => import("./pages/admin/SiteSettings"));

const PageMotion: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <motion.div
    variants={pageVariants}
    initial="initial"
    animate="animate"
    exit="exit"
  >
    {children}
  </motion.div>
);

const StorefrontLayout: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="storefront-shell min-h-screen flex flex-col bg-[#FFFFFF] text-[#1A1A1A] relative">
      <Navbar onMenuClick={() => setSidebarOpen(true)} />
      <div className="flex min-w-0 flex-1">
        <StorefrontSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="relative z-10 flex-1">{children}</main>
          <Footer />
        </div>
      </div>
      <CartDrawer />
      <ToastContainer />
    </div>
  );
};

const AnimatedRoutes: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const catalogueProducts = useDataStore((state) => state.products);
  const catalogueCategories = useDataStore((state) => state.categories);
  const scrollPositions = useRef<Record<string, number>>({});

  useEffect(() => {
    const locationKey = location.key;
    if (location.hash) {
      requestAnimationFrame(() => document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView());
    } else if (navigationType === "POP") {
      requestAnimationFrame(() => window.scrollTo({ top: scrollPositions.current[locationKey] || 0, left: 0, behavior: "auto" }));
    } else {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
    return () => {
      scrollPositions.current[locationKey] = window.scrollY;
    };
  }, [location.key, location.hash, navigationType]);

  useEffect(() => {
    const state = useDataStore.getState();
    const segments = location.pathname.split("/").filter(Boolean);
    const category = segments[0] === "category" ? state.categories.find((item) => item.slug === segments[1]) : undefined;
    const product = segments[0] === "product" ? state.products.find((item) => item.id === segments[1] || slugify(item.name_en) === segments[1]) : undefined;
    const staticPages: Record<string, { title: string; description: string }> = {
      "/": { title: "Men's Fashion in Pakistan", description: "Shop the current ARTS APPAREL men's clothing catalogue." },
      "/products/all": { title: location.search.includes("featured=true") ? "Featured Products" : "All Products", description: "Browse currently available ARTS APPAREL products." },
      "/search": { title: "Search Products", description: "Search the ARTS APPAREL product catalogue." },
      "/about": { title: "About ARTS APPAREL", description: "Learn about ARTS APPAREL, based in Sadiqabad, Pakistan." },
      "/contact": { title: "Contact ARTS APPAREL", description: "Contact ARTS APPAREL customer support." },
      "/track": { title: "Track Your Order", description: "Check your ARTS APPAREL order using your order number and registered phone." },
      "/cart": { title: "Shopping Cart", description: "Review the products in your ARTS APPAREL shopping cart." },
      "/checkout": { title: "Checkout", description: "Confirm your delivery details and payment method." },
      "/privacy": { title: "Privacy Policy", description: "Read the ARTS APPAREL privacy policy." },
      "/terms": { title: "Terms & Conditions", description: "Read the ARTS APPAREL store terms and conditions." },
      "/returns": { title: "Returns & Exchanges", description: "Read the ARTS APPAREL return and exchange policy." },
      "/login": { title: "Sign In", description: "Sign in to your ARTS APPAREL account." },
      "/signup": { title: "Create an Account", description: "Create your ARTS APPAREL customer account." },
      "/assistant": { title: "AI Fashion Assistant", description: "Get product and outfit styling help from ARTS APPAREL." },
      "/join-arts-team": { title: "Join the ARTS APPAREL Team", description: "Apply to become an ARTS APPAREL agent partner." },
      "/forgot-password": { title: "Forgot Password", description: "Request a secure password reset link for your ARTS APPAREL account." },
      "/reset-password": { title: "Reset Password", description: "Set a new password for your ARTS APPAREL account." },
      "/pending-approval": { title: "Account Pending Approval", description: "Check the status of your ARTS APPAREL agent application." },
      "/account": { title: "My Account", description: "Manage your ARTS APPAREL customer account." },
      "/account/orders": { title: "My Orders", description: "View your ARTS APPAREL order history." },
      "/account/profile": { title: "My Profile", description: "Manage your ARTS APPAREL profile details." },
      "/account/addresses": { title: "Saved Addresses", description: "Manage your saved delivery addresses." },
      "/account/wishlist": { title: "My Wishlist", description: "View products saved to your ARTS APPAREL wishlist." },
      "/team/login": { title: "Agent Sign In", description: "Sign in to the ARTS APPAREL agent portal." },
      "/team": { title: "Agent Dashboard", description: "Manage your ARTS APPAREL agent account." },
      "/team/referrals": { title: "Agent Referrals", description: "Review your assigned ARTS APPAREL referrals." },
      "/team/commission": { title: "Agent Commission", description: "Review your ARTS APPAREL commission records." },
      "/team/withdrawal": { title: "Agent Withdrawals", description: "Review your ARTS APPAREL withdrawal requests." },
      "/team/profile": { title: "Agent Profile", description: "Manage your ARTS APPAREL agent profile." },
      "/admin/login": { title: "Admin Sign In", description: "Sign in to the ARTS APPAREL administration portal." },
      "/admin": { title: "Store Administration", description: "Manage the ARTS APPAREL online store." },
      "/admin/dashboard": { title: "Admin Dashboard", description: "Store overview and management tools." },
      "/admin/products": { title: "Manage Products", description: "Manage the ARTS APPAREL product catalogue." },
      "/admin/products/new": { title: "Add Product", description: "Add a product to the ARTS APPAREL catalogue." },
      "/admin/categories": { title: "Manage Categories", description: "Manage ARTS APPAREL product categories." },
      "/admin/orders": { title: "Manage Orders", description: "Review and manage customer orders." },
      "/admin/customers": { title: "Manage Customers", description: "Manage ARTS APPAREL customer accounts." },
      "/admin/discounts": { title: "Manage Discounts", description: "Manage product and category discounts." },
      "/admin/team": { title: "Manage Agents", description: "Review ARTS APPAREL agent applications and accounts." },
      "/admin/commissions": { title: "Manage Commissions", description: "Review agent commission records." },
      "/admin/withdrawals": { title: "Manage Withdrawals", description: "Review agent payout requests." },
      "/admin/delivery": { title: "Delivery Settings", description: "Manage delivery city rates." },
      "/admin/banners": { title: "Manage Banners", description: "Manage ARTS APPAREL storefront banners." },
      "/admin/reports": { title: "Store Reports", description: "Review ARTS APPAREL store reports." },
      "/admin/settings": { title: "Store Settings", description: "Manage ARTS APPAREL store settings." },
      "*": { title: "Page Not Found", description: "The requested ARTS APPAREL page could not be found." },
    };
    const dynamicPage = segments[0] === "order-confirmation"
      ? { title: "Order Confirmation", description: "Review your ARTS APPAREL order confirmation." }
      : segments[0] === "account" && segments[1] === "orders" && segments[2]
      ? { title: "Order Details", description: "Review your ARTS APPAREL order details." }
      : segments[0] === "admin" && segments[1] === "orders" && segments[2]
      ? { title: "Admin Order Details", description: "Review and manage this ARTS APPAREL order." }
      : segments[0] === "admin" && segments[1] === "products" && segments[2] && segments[2] !== "new"
      ? { title: "Edit Product", description: "Edit an ARTS APPAREL catalogue product." }
      : undefined;
    const page = product
      ? { title: product.name_en + " | ARTS APPAREL", description: product.name_en + " in " + (product.colors || []).join(", ") + ". Available sizes: " + (product.sizes || []).join(", ") + "." }
      : category
      ? { title: category.name_en + " | ARTS APPAREL", description: "Browse available " + category.name_en + " in the ARTS APPAREL catalogue." }
      : dynamicPage || staticPages[location.pathname] || staticPages["*"];
    document.title = page.title + (page.title.includes("ARTS APPAREL") ? "" : " | ARTS APPAREL");
    const setMeta = (key: string, value: string, attribute: "name" | "property" = "name") => {
      const selector = 'meta[' + attribute + '="' + key + '"]';
      let element = document.head.querySelector<HTMLMetaElement>(selector);
      if (!element) {
        element = document.createElement("meta");
        element.setAttribute(attribute, key);
        document.head.appendChild(element);
      }
      element.content = value;
    };
    setMeta("description", page.description);
    setMeta("og:title", document.title, "property");
    setMeta("og:description", page.description, "property");
    setMeta("og:type", "website", "property");
    setMeta("og:url", "https://artsapparelsdk.com" + location.pathname, "property");
    if (product?.images?.[0]) {
      setMeta("og:image", product.images[0], "property");
      setMeta("twitter:image", product.images[0]);
      setMeta("twitter:card", "summary_large_image");
    } else {
      document.head.querySelector('meta[property="og:image"]')?.remove();
      document.head.querySelector('meta[name="twitter:image"]')?.remove();
      setMeta("twitter:card", "summary");
    }
    setMeta("twitter:title", document.title);
    setMeta("twitter:description", page.description);
    const privatePage = ["/admin", "/account", "/team", "/login", "/signup", "/forgot-password", "/reset-password", "/checkout", "/cart", "/order-confirmation", "/track"].some((prefix) => location.pathname === prefix || location.pathname.startsWith(prefix + "/"));
    setMeta("robots", privatePage ? "noindex,nofollow" : "index,follow");
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = "https://artsapparelsdk.com" + location.pathname + (location.pathname === "/products/all" && location.search.includes("featured=true") ? "?featured=true" : "");
  }, [location.pathname, location.search, catalogueProducts, catalogueCategories]);

  return (
    <AnimatePresence mode="wait">
      <React.Suspense
        fallback={
          <div className="min-h-[12vh] grid place-items-center text-xs font-semibold tracking-widest text-[#666666]">
            Loading page…
          </div>
        }
      >
      <Routes location={location} key={location.pathname}>
        {/* Floating customer assistant over the storefront */}
        <Route
          path="/assistant"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Home />
              </PageMotion>
              <ChatPage />
            </StorefrontLayout>
          }
        />

        {/* Customer Storefront Routes */}
        <Route
          path="/"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Home />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/category/:slug"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Category />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/product/:id"
          element={
            <StorefrontLayout>
              <PageMotion>
                <ProductDetail />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/cart"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Cart />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/checkout"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Checkout />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/order-confirmation/:id"
          element={
            <StorefrontLayout>
              <PageMotion>
                <OrderConfirmation />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/track"
          element={
            <StorefrontLayout>
              <PageMotion>
                <TrackOrder />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route path="/products/all" element={<StorefrontLayout><PageMotion><Search /></PageMotion></StorefrontLayout>} />
        <Route
          path="/search"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Search />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/about"
          element={
            <StorefrontLayout>
              <PageMotion>
                <About />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Contact />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route path="/privacy" element={<StorefrontLayout><PageMotion><LegalPage /></PageMotion></StorefrontLayout>} />
        <Route path="/terms" element={<StorefrontLayout><PageMotion><LegalPage /></PageMotion></StorefrontLayout>} />
        <Route path="/returns" element={<StorefrontLayout><PageMotion><LegalPage /></PageMotion></StorefrontLayout>} />

        {/* Secret Agent Application Page (no public links) */}
        <Route
          path="/join-arts-team"
          element={
            <StorefrontLayout>
              <PageMotion>
                <AgentApply />
              </PageMotion>
            </StorefrontLayout>
          }
        />

        {/* Auth Routes */}
        <Route
          path="/login"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Login />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route path="/forgot-password" element={<StorefrontLayout><PageMotion><ForgotPassword /></PageMotion></StorefrontLayout>} />
        <Route path="/reset-password" element={<StorefrontLayout><PageMotion><ResetPassword /></PageMotion></StorefrontLayout>} />
        <Route
          path="/signup"
          element={
            <StorefrontLayout>
              <PageMotion>
                <Signup />
              </PageMotion>
            </StorefrontLayout>
          }
        />
        <Route
          path="/pending-approval"
          element={
            <StorefrontLayout>
              <PageMotion>
                <PendingApproval />
              </PageMotion>
            </StorefrontLayout>
          }
        />

        {/* Customer Account Hub (Protected) */}
        <Route
          path="/account"
          element={
            <ProtectedRoute>
              <StorefrontLayout>
                <PageMotion>
                  <AccountDashboard />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/orders"
          element={
            <ProtectedRoute>
              <StorefrontLayout>
                <PageMotion>
                  <AccountOrders />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/orders/:id"
          element={
            <ProtectedRoute>
              <StorefrontLayout>
                <PageMotion>
                  <AccountOrderDetail />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/profile"
          element={
            <ProtectedRoute>
              <StorefrontLayout>
                <PageMotion>
                  <AccountProfile />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/addresses"
          element={
            <ProtectedRoute>
              <StorefrontLayout>
                <PageMotion>
                  <AccountAddresses />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/account/wishlist"
          element={
            <StorefrontLayout>
              <PageMotion>
                <AccountWishlist />
              </PageMotion>
            </StorefrontLayout>
          }
        />

        {/* Private team login: deliberately not linked from public navigation */}
        <Route path="/team/login" element={<PageMotion><TeamLogin /></PageMotion>} />

        {/* Partner Agent Referral Hub (Protected — Approved Agents Only) */}
        <Route
          path="/team"
          element={
            <ProtectedRoute requiredRole="agent">
              <StorefrontLayout>
                <PageMotion>
                  <TeamDashboard />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/team/referrals"
          element={
            <ProtectedRoute requiredRole="agent">
              <StorefrontLayout>
                <PageMotion>
                  <MyReferrals />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/team/commission"
          element={
            <ProtectedRoute requiredRole="agent">
              <StorefrontLayout>
                <PageMotion>
                  <Commission />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/team/withdrawal"
          element={
            <ProtectedRoute requiredRole="agent">
              <StorefrontLayout>
                <PageMotion>
                  <Withdrawal />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/team/profile"
          element={
            <ProtectedRoute requiredRole="agent">
              <StorefrontLayout>
                <PageMotion>
                  <TeamProfile />
                </PageMotion>
              </StorefrontLayout>
            </ProtectedRoute>
          }
        />

        {/* Admin Panel (Separate Layout — Protected by requiredRole="admin") */}
        <Route
          path="/admin/login"
          element={
            <>
              <PageMotion>
                <AdminLogin />
              </PageMotion>
              <ToastContainer />
            </>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminDashboard />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminDashboard />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminProducts />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products/new"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminProductForm />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/products/:id/edit"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminProductForm />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/categories"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminCategories />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminOrders />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/orders/:id"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminOrderDetail />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminCustomers />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/discounts"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminDiscounts />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/team"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminTeamMembers />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/commissions"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminCommissions />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/withdrawals"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminWithdrawals />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/delivery"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminDeliveryRates />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/banners"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminBanners />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminReports />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute requiredRole="admin">
              <PageMotion>
                <AdminSiteSettings />
              </PageMotion>
              <ToastContainer />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <StorefrontLayout>
              <PageMotion>
                <NotFound />
              </PageMotion>
            </StorefrontLayout>
          }
        />
      </Routes>
      </React.Suspense>
    </AnimatePresence>
  );
};

export function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const userId = useAuthStore((s) => s.user?.id || null);

  // Load the live Supabase catalog for storefront and admin routes alike.
  useProducts();

  useEffect(() => {
    void initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    supabase
      .from("site_settings")
      .select("key,value")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Unable to load site settings:", error.message);
          return;
        }
        const settings = Object.fromEntries((data || []).map((row: { key: string; value: string }) => [row.key, row.value]));
        useDataStore.setState((state) => ({
          siteSettings: { ...state.siteSettings, ...settings },
        }));
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let cancelled = false;

    supabase
      .from("city_delivery_rates")
      .select("*")
      .eq("is_active", true)
      .order("city_name")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Unable to load delivery rates:", error.message);
          return;
        }
        useDataStore.setState({
          deliveryRates: (data || []).map((row: any) => ({
            id: row.id,
            city_name: row.city_name,
            charge: Number(row.charge),
            is_active: Boolean(row.is_active),
          })),
        });
      });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadAccountData = async () => {
      if (!isSupabaseConfigured || !userId) {
        useDataStore.setState({
          orders: [],
          orderItems: [],
          users: [],
          commissions: [],
          withdrawalRequests: [],
          addresses: [],
          wishlist: [],
        });
        return;
      }

      const [ordersResult, usersResult, commissionsResult, withdrawalsResult] = await Promise.all([
        supabase
          .from("orders")
          .select("*, order_items(*)")
          .order("created_at", { ascending: false }),
        supabase.from("users").select("*").order("created_at", { ascending: false }),
        supabase.from("commissions").select("*").order("created_at", { ascending: false }),
        supabase.from("withdrawal_requests").select("*").order("created_at", { ascending: false }),
      ]);

      if (cancelled) return;

      if (ordersResult.error) {
        console.error("Unable to load Supabase orders:", ordersResult.error.message);
      } else {
        const allItems: OrderItem[] = [];
        const orders: Order[] = (ordersResult.data || []).map((row: any) => {
          const items: OrderItem[] = (row.order_items || []).map((item: any) => ({
            id: item.id,
            order_id: item.order_id,
            product_id: item.product_id || "",
            product_name_en: item.product_name_en,
            name_en: item.product_name_en,
            product_image: item.product_image || "",
            image: item.product_image || "",
            quantity: Number(item.quantity),
            size: item.size || "",
            color: item.color || "",
            unit_price: Number(item.unit_price),
            final_unit_price: Number(item.unit_price),
            original_price: Number(item.original_price),
            discount_percent: Number(item.original_price) > 0
              ? Math.round((1 - Number(item.unit_price) / Number(item.original_price)) * 100)
              : 0,
          }));
          allItems.push(...items);

          return {
            id: row.id,
            order_number: row.order_number,
            customer_id: row.customer_id,
            customer_name: row.customer_name,
            customer_phone: row.customer_phone,
            agent_id: row.agent_id,
            referral_code: row.referral_code,
            status: row.status,
            payment_method: row.payment_method,
            payment_status: row.payment_status,
            transaction_id: row.transaction_id,
            subtotal: Number(row.subtotal),
            delivery_charge: Number(row.delivery_charge),
            discount_amount: Number(row.discount_amount),
            total_amount: Number(row.total_amount),
            delivery_city: row.delivery_city,
            delivery_address: row.delivery_address,
            admin_note: row.admin_note,
            notes: row.customer_note || null,
            created_at: row.created_at,
            updated_at: row.updated_at,
            items,
          };
        });

        useDataStore.setState({ orders, orderItems: allItems });
      }

      if (usersResult.error) {
        console.error("Unable to load Supabase users:", usersResult.error.message);
      } else {
        const users: User[] = (usersResult.data || []).map((row: any) => ({
          ...row,
          full_name: row.full_name || "",
          phone: row.phone || "",
          referral_code: row.referral_code || null,
          is_approved: Boolean(row.is_approved),
          is_blocked: Boolean(row.is_blocked),
        }));
        useDataStore.setState({ users });
      }

      if (commissionsResult.error) {
        console.error("Unable to load Supabase commissions:", commissionsResult.error.message);
      } else {
        const commissions: CommissionRecord[] = (commissionsResult.data || []).map((row: any) => ({
          ...row,
          amount: row.amount == null ? null : Number(row.amount),
        }));
        useDataStore.setState({ commissions });
      }

      if (withdrawalsResult.error) {
        console.error("Unable to load Supabase withdrawals:", withdrawalsResult.error.message);
      } else {
        const withdrawals: WithdrawalRequest[] = (withdrawalsResult.data || []).map((row: any) => ({
          ...row,
          amount: Number(row.amount),
        }));
        useDataStore.setState({ withdrawalRequests: withdrawals });
      }
    };

    void loadAccountData();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <BrowserRouter>
      <CustomCursor />
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

export default App;
