/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminLoginView } from './components/admin/AdminLoginView';
import {
  AdminOrdersModal,
  RealtimeOrderAlertBanner,
} from './components/admin/AdminOrdersModal';
import { InventoryBatchesTab } from './components/admin/InventoryBatchesTab';
import { OrdersTab } from './components/admin/OrdersTab';
import { OverviewTab } from './components/admin/OverviewTab';
import { ProductsTab } from './components/admin/ProductsTab';
import { CartDrawer } from './components/storefront/CartDrawer';
import {
  CustomerOrderLookupModal,
  CustomerOrderNotifier,
  rememberCustomerOrderIdentity,
} from './components/storefront/CustomerOrderRealtimePortal';
import {
  CUSTOMER_PHONE_EVENT,
  CUSTOMER_TRACK_PHONE_KEY,
} from './components/storefront/OrderTrackingSystem';
import { ProductDetailModal } from './components/storefront/ProductDetailModal';
import { INITIAL_SEED_SOWER_MEMBERS } from './components/storefront/SeedSowersSection';
import { SEED_STORIES } from './components/storefront/SeedStoriesSection';
import { INITIAL_JOURNEY_STEPS } from './components/storefront/StartupJourneySection';
import { StorefrontHeader } from './components/storefront/StorefrontHeader';
import {
  MobileBottomTabId,
  MobileExploreSubTabId,
  MobileJourneySubTabId,
  StorefrontView,
} from './components/storefront/StorefrontView';
import ProductTracePage from './components/ProductTracePage';
import { CONTACT_PHONE } from './data/seedData';
import {
  appStatusToRealtimeStatus,
  isPendingOrderStatus,
  mapRealtimeOrderToAppOrder,
  RealtimeOrderStatus,
  realtimeStatusToAppStatus,
  useRealtimeOrders,
} from './hooks/useRealtimeOrders';
import { AdminSession, authService } from './services/authService';
import {
  appStorageService,
  batchService,
  CreateOrderInput,
  inventoryService,
  orderService,
  productService,
  RecordBatchInput,
  seedMakerService,
} from './services/dataService';
import {
  deleteProductPricingRow,
  fetchProductPricing,
  fetchProjectFinance,
  mergePricingIntoProducts,
  ProjectFinanceSettings,
  readLocalFinanceSettings,
  subscribeFinanceAndPricingRealtime,
  upsertProductPricingRows,
  upsertProjectFinance,
  writeLocalFinanceSettings,
} from './services/financeSyncService';
import {
  CLOUD_SAVED_TOAST,
  loadOrSeedSiteContent,
  subscribeSiteContentRealtime,
  upsertSiteContentPatch,
} from './services/siteContentService';
import { getSupabaseClient } from './services/supabaseClient';
import {
  AdminTab,
  CartItem,
  Order,
  OrderStatus,
  Product,
  ProductionBatch,
  RawMaterial,
  SeedMaker,
  StorefrontNav,
} from './types';
import {
  applyOrderStatusTransitionToProducts,
  executeAtomicOrderInventoryTransaction,
  extractOrderLineItems,
  getAuthoritativeOrderInventoryState,
  recordOrderInventoryLedgerState,
  toOrderLifecycleState,
  tryInvokeSupabaseAtomicOrderRpc,
  tryInvokeSupabaseCancelOrderRpc,
} from './utils/inventoryOrderEngine';
import { normalizeProductRating } from './utils/productMetrics';
import {
  computeProductReviewSummary,
  deleteProductReviewFromSupabase,
  fetchProductReviewsFromSupabase,
  mergeProductReviews,
  ProductReview,
  readProductReviewsLocal,
  saveProductReviewsLocal,
  submitProductReviewToSupabase,
} from './utils/productReviewsEngine';
import {
  readReviewDeepLinkFromUrl,
  triggerRealTimeReviewRequest,
} from './utils/reviewNotificationClient';
import { exportStandaloneHtml } from './utils/standaloneHtmlExporter';
import { toValidOrderUuid } from './utils/viettelPost';

const PAGE_BACKGROUND_IMAGE = '/assets/aistudio/Gemini_Generated_Image__22__b0fe5563.png';

function readInitialModeFromUrl(): { wantsAdmin: boolean; batchCode: string } {
  if (typeof window === 'undefined') return { wantsAdmin: false, batchCode: '' };
  const params = new URLSearchParams(window.location.search);
  return {
    wantsAdmin: params.get('admin') === '1' || params.get('edit') === '1',
    batchCode: params.get('lot') || params.get('batch') || params.get('code') || params.get('qr') || '',
  };
}

export default function App() {
  const initialUrl = useMemo(() => readInitialModeFromUrl(), []);

  const [isTracePageRoute, setIsTracePageRoute] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return /\/truy-xuat\/?$/i.test(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePop = () => {
      setIsTracePageRoute(/\/truy-xuat\/?$/i.test(window.location.pathname));
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  // Admin auth & view state
  const [session, setSession] = useState<AdminSession>(() => authService.getSession());
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(initialUrl.wantsAdmin);
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [adminTab, setAdminTab] = useState<AdminTab>('products');
  const [activeNav, setActiveNav] = useState<StorefrontNav>(
    initialUrl.batchCode ? 'passport' : 'home'
  );
  const [selectedBatchCode, setSelectedBatchCode] = useState<string>(initialUrl.batchCode);
  const [toastMessage, setToastMessage] = useState<string>('');
  const [exportingHtml, setExportingHtml] = useState<boolean>(false);
  const [ordersModalOpen, setOrdersModalOpen] = useState<boolean>(false);
  const [orderLookupOpen, setOrderLookupOpen] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<MobileBottomTabId>('home');
  const [mobileSearchQuery, setMobileSearchQuery] = useState<string>('');
  const [mobileExploreSubTab, setMobileExploreSubTab] =
    useState<MobileExploreSubTabId>('map');
  const [mobileJourneySubTab, setMobileJourneySubTab] =
    useState<MobileJourneySubTabId>('evidence');

  // Zero-config Cloud Sync Orders (JSONBlob hltx_trangxa_orders_cloud_2026 + hltx_orders_backup_v1 + optional Supabase)
  const supabase = useMemo(() => getSupabaseClient(), []);
  const {
    orders: realtimeOrders,
    newOrderAlert,
    setNewOrderAlert,
    isSyncing: isSyncingOrders,
    fetchOrders: refreshRealtimeOrders,
    submitOrder: submitRealtimeOrder,
    changeStatus: changeRealtimeOrderStatus,
    saveTrackingCode: saveRealtimeTrackingCode,
    removeOrder: removeRealtimeOrder,
  } = useRealtimeOrders(supabase, session.authenticated);

  // Persistent domain state (loaded via Supabase site_content + local cache)
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [materials, setMaterials] = useState<RawMaterial[]>([]);
  const [batches, setBatches] = useState<ProductionBatch[]>([]);
  const [seedMakers, setSeedMakers] = useState<SeedMaker[]>([]);
  const [hotline, setHotline] = useState<string>(CONTACT_PHONE);
  const [financeSettings, setFinanceSettings] = useState<ProjectFinanceSettings>(() =>
    readLocalFinanceSettings()
  );
  const [loading, setLoading] = useState<boolean>(true);

  // Storefront interactive state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [activeProductDetail, setActiveProductDetail] = useState<Product | null>(null);
  const [reviewDeepLink, setReviewDeepLink] = useState<{ openForm: boolean; lookup: string }>({
    openForm: false,
    lookup: '',
  });
  const reviewDeepLinkHandledRef = useRef<boolean>(false);
  const [productReviews, setProductReviews] = useState<ProductReview[]>(() =>
    readProductReviewsLocal()
  );

  // Mở thẳng hộp thoại đánh giá xác thực khi khách bấm nút từ Email / Push Notification (?reviewOrder=...&reviewProduct=...)
  useEffect(() => {
    if (reviewDeepLinkHandledRef.current || products.length === 0) return;
    const link = readReviewDeepLinkFromUrl();
    if (!link) return;
    reviewDeepLinkHandledRef.current = true;
    const matched =
      (link.reviewProduct &&
        products.find(
          (p) =>
            p.id === link.reviewProduct ||
            p.name.toLowerCase().includes(link.reviewProduct.toLowerCase())
        )) ||
      products[0];
    if (matched) {
      setReviewDeepLink({
        openForm: true,
        lookup: link.reviewPhone || link.reviewOrder,
      });
      setActiveProductDetail(matched);
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('reviewOrder');
        cleanUrl.searchParams.delete('reviewProduct');
        cleanUrl.searchParams.delete('reviewPhone');
        window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
      }
    }
  }, [products]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 4000);
  }, []);

  useEffect(() => {
    let mounted = true;
    const readJsonArray = (key: string) => {
      try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return undefined;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    };

    appStorageService.loadAll().then(async (data) => {
      if (!mounted) return;
      setProducts(data.products);
      setOrders(data.orders);
      setMaterials(data.materials);
      setBatches(data.batches);
      setSeedMakers(data.seedMakers);
      if (!initialUrl.batchCode && data.batches[0]) {
        setSelectedBatchCode(data.batches[0].batchCode);
      }
      setLoading(false);

      // Tải dữ liệu thật từ Supabase `site_content` (id = 'main_config'), tự động seed nếu còn trống ({})
      const synced = await loadOrSeedSiteContent(() => ({
        hotline: CONTACT_PHONE,
        products: data.products,
        batches: data.batches,
        seedStories: readJsonArray('hltx_seed_stories_v1') || SEED_STORIES,
        seedSowerMembers:
          readJsonArray('hltx_seed_sower_members_v1') || INITIAL_SEED_SOWER_MEMBERS,
        evidencePhotos: readJsonArray('hltx_admin_evidence_photos_v1') || [],
        startupJourney: readJsonArray('hltx_startup_journey_v1') || INITIAL_JOURNEY_STEPS,
        linkQrItems: readJsonArray('hatlanh_link_qr_evidences_v1'),
        videos: readJsonArray('hatlanh_videos_metadata_v1'),
        circularItems: readJsonArray('hatlanh_circular_items_v1'),
        impactItems: readJsonArray('hatlanh_impact_items_v1'),
        projectMessages: readJsonArray('hltx_project_messages_v1'),
        productReviews: readProductReviewsLocal(),
      }));

      if (!mounted) return;
      let latestProducts = data.products;
      if (Array.isArray(synced.products) && synced.products.length > 0) {
        const normalizedProducts = productService.syncFromCloud(synced.products);
        latestProducts = normalizedProducts;
        setProducts(normalizedProducts);
      }
      if (Array.isArray(synced.batches) && synced.batches.length > 0) {
        const normalizedBatches = batchService.syncFromCloud(synced.batches);
        setBatches(normalizedBatches);
      }
      if (synced.hotline) {
        setHotline(synced.hotline);
      }

      const syncedRecord = synced as Record<string, unknown>;
      if (syncedRecord.projectFinance && typeof syncedRecord.projectFinance === 'object') {
        const pf = syncedRecord.projectFinance as Partial<ProjectFinanceSettings>;
        const mergedSiteFinance: ProjectFinanceSettings = {
          initialCapital: Math.max(0, Math.round(Number(pf.initialCapital) || 0)),
          extraCost: Math.max(0, Math.round(Number(pf.extraCost) || 0)),
          capitalNote: String(pf.capitalNote || ''),
          updatedAt: pf.updatedAt,
        };
        writeLocalFinanceSettings(mergedSiteFinance);
        setFinanceSettings(mergedSiteFinance);
      }

      // Đồng bộ vốn đầu tư ban đầu (public.project_finance), bảng giá/tồn (public.product_pricing) và đánh giá (public.product_reviews)
      const [finRes, pricingRes, remoteReviews] = await Promise.all([
        fetchProjectFinance(),
        fetchProductPricing(),
        fetchProductReviewsFromSupabase(getSupabaseClient()),
      ]);
      if (!mounted) return;
      const mergedReviews = mergeProductReviews(
        readProductReviewsLocal(),
        Array.isArray(synced.productReviews) ? synced.productReviews : [],
        remoteReviews
      );
      saveProductReviewsLocal(mergedReviews);
      setProductReviews(mergedReviews);

      setFinanceSettings(finRes.settings);
      if (pricingRes.rows.length > 0) {
        const mergedWithPricing = mergePricingIntoProducts(latestProducts, pricingRes.rows);
        const normalizedPricing = productService.syncFromCloud(mergedWithPricing);
        setProducts(normalizedPricing);
      } else if (pricingRes.fromCloud && latestProducts.length > 0) {
        // Bảng product_pricing đã sẵn sàng nhưng còn trống -> tự động đồng bộ danh mục hiện tại lên
        void upsertProductPricingRows(latestProducts);
      }
    });

    // Lắng nghe Realtime trên bảng `site_content` (id = 'main_config')
    const unsubscribeRealtime = subscribeSiteContentRealtime((remote) => {
      if (!mounted) return;
      if (Array.isArray(remote.productReviews)) {
        setProductReviews((prev) => {
          const merged = mergeProductReviews(prev, remote.productReviews);
          saveProductReviewsLocal(merged);
          return merged;
        });
      }
      if (Array.isArray(remote.products) && remote.products.length > 0) {
        const normalizedProducts = productService.syncFromCloud(remote.products);
        setProducts(normalizedProducts);
      }
      if (Array.isArray(remote.batches) && remote.batches.length > 0) {
        const normalizedBatches = batchService.syncFromCloud(remote.batches);
        setBatches(normalizedBatches);
      }
      if (remote.hotline) {
        setHotline(remote.hotline);
      }
      const remoteRec = remote as Record<string, unknown>;
      if (remoteRec.projectFinance && typeof remoteRec.projectFinance === 'object') {
        const pf = remoteRec.projectFinance as Partial<ProjectFinanceSettings>;
        const nextFin: ProjectFinanceSettings = {
          initialCapital: Math.max(0, Math.round(Number(pf.initialCapital) || 0)),
          extraCost: Math.max(0, Math.round(Number(pf.extraCost) || 0)),
          capitalNote: String(pf.capitalNote || ''),
          updatedAt: pf.updatedAt,
        };
        writeLocalFinanceSettings(nextFin);
        setFinanceSettings(nextFin);
      }
    });

    // Lắng nghe Realtime trên 2 bảng `project_finance` và `product_pricing`
    const unsubscribeFinance = subscribeFinanceAndPricingRealtime(
      (nextSettings) => {
        if (!mounted) return;
        setFinanceSettings(nextSettings);
      },
      async () => {
        const pricingRes = await fetchProductPricing();
        if (!mounted || pricingRes.rows.length === 0) return;
        setProducts((prev) => {
          const merged = mergePricingIntoProducts(prev, pricingRes.rows);
          return productService.syncFromCloud(merged);
        });
      }
    );

    return () => {
      mounted = false;
      unsubscribeRealtime();
      unsubscribeFinance();
    };
  }, [initialUrl.batchCode]);

  // Sync URL query param (?admin=1 / ?edit=1) when switching views
  const setAdminPanelRoute = useCallback((nextOpen: boolean) => {
    setShowAdminPanel(nextOpen);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (nextOpen) {
        url.searchParams.set('admin', '1');
        url.searchParams.delete('edit');
      } else {
        url.searchParams.delete('admin');
        url.searchParams.delete('edit');
      }
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleLogin = useCallback(
    async (username: string, password: string) => {
      const nextSession = await authService.login(username, password);
      setSession(nextSession);
      setLoginModalOpen(false);
      setAdminPanelRoute(true);
      showToast(`Chào mừng ${nextSession.displayName} đăng nhập thành công!`);
    },
    [setAdminPanelRoute, showToast]
  );

  const handleLogout = useCallback(async () => {
    await authService.logout();
    setSession({ authenticated: false, displayName: '', username: '' });
    setAdminPanelRoute(false);
    showToast('Đã đăng xuất khỏi tài khoản Quản trị.');
  }, [setAdminPanelRoute, showToast]);

  const handleRequestAdminAccess = useCallback(() => {
    if (session.authenticated) {
      setAdminPanelRoute(true);
    } else {
      setLoginModalOpen(true);
    }
  }, [session.authenticated, setAdminPanelRoute]);

  // Đặt hàng nhanh 1 chạm: kiểm tra tồn kho (stock > 0), chọn sẵn sản phẩm và mở bảng đặt đơn
  const handleQuickOrder = useCallback(
    (product: Product, quantity = 1) => {
      const liveProd = products.find((p) => p.id === product.id) || product;
      const available = Math.max(0, Math.round(Number(liveProd.stock) || 0));
      if (!liveProd.inStock || available <= 0) {
        showToast(`Sản phẩm "${liveProd.name}" hiện tạm hết hàng trong kho.`);
        return;
      }
      const safeQty = Math.min(available, Math.max(1, Math.round(quantity)));
      setCart([{ product: liveProd, quantity: safeQty }]);
      setCartOpen(true);
    },
    [products, showToast]
  );

  // Thêm món mua kèm ngay trong bảng đặt đơn nhanh ("+ Thêm sản phẩm khác")
  const handleAddExtraProduct = useCallback(
    (product: Product) => {
      const liveProd = products.find((p) => p.id === product.id) || product;
      const available = Math.max(0, Math.round(Number(liveProd.stock) || 0));
      if (!liveProd.inStock || available <= 0) {
        showToast(`Sản phẩm "${liveProd.name}" hiện tạm hết hàng trong kho.`);
        return;
      }
      setCart((prev) => {
        const existing = prev.find((item) => item.product.id === liveProd.id);
        if (existing) {
          if (existing.quantity >= available) {
            showToast(`"${liveProd.name}" chỉ còn tối đa ${available} phần trong kho.`);
            return prev;
          }
          return prev.map((item) =>
            item.product.id === liveProd.id
              ? { ...item, product: liveProd, quantity: Math.min(available, item.quantity + 1) }
              : item
          );
        }
        return [...prev, { product: liveProd, quantity: 1 }];
      });
    },
    [products, showToast]
  );

  const handleUpdateCartQty = useCallback(
    (productId: string, delta: number) => {
      const liveProd = products.find((p) => p.id === productId);
      const maxStock = liveProd ? Math.max(0, Math.round(Number(liveProd.stock) || 0)) : Infinity;
      setCart((prev) =>
        prev
          .map((item) => {
            if (item.product.id !== productId) return item;
            const requested = item.quantity + delta;
            if (delta > 0 && requested > maxStock) {
              showToast(`"${item.product.name}" chỉ còn ${maxStock} phần trong kho.`);
              return { ...item, quantity: Math.max(0, maxStock) };
            }
            return { ...item, quantity: Math.max(0, requested) };
          })
          .filter((item) => item.quantity > 0)
      );
    },
    [products, showToast]
  );

  const handleRemoveCartItem = useCallback((productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const handleCustomerCheckout = useCallback(
    async (formData: {
      customerName: string;
      customerPhone: string;
      customerAddress: string;
      note: string;
    }) => {
      const items = cart.map((c) => ({
        productId: c.product.id,
        productName: c.product.name,
        packaging: c.product.packaging,
        quantity: c.quantity,
        unitPrice: c.product.price,
        unitCost: c.product.costPrice,
      }));

      // 1. Lấy tồn kho mới nhất từ Supabase trước khi kiểm tra để tránh xung đột khi nhiều khách mua cùng lúc
      const rollbackProducts = products;
      let latestProducts = products;
      try {
        const pricingRes = await fetchProductPricing();
        if (pricingRes.fromCloud && pricingRes.rows.length > 0) {
          latestProducts = mergePricingIntoProducts(products, pricingRes.rows);
          productService.syncFromCloud(latestProducts);
          setProducts(latestProducts);
        }
      } catch {
        // giữ dữ liệu hiện có nếu ngoại tuyến
      }

      // 2. Kiểm tra & tính giao dịch nguyên tử (sắp xếp theo productId, toàn bộ đạt stock >= qty mới cho qua)
      const txPreview = executeAtomicOrderInventoryTransaction(latestProducts, items, 'PENDING');
      if (!txPreview.success) {
        throw new Error(txPreview.message);
      }

      let createdOrderId = '';
      try {
        const result = await orderService.create({
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
          customerAddress: formData.customerAddress,
          note: formData.note,
          source: 'web',
          items,
        });
        createdOrderId = result.order.id;

        // 3. Nếu Supabase đã cài RPC process_successful_order -> chạy ACID transaction ở tầng DB trước
        const rpcRes = await tryInvokeSupabaseAtomicOrderRpc(getSupabaseClient(), {
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
          status: 'PENDING',
          orderUuid: result.order.id,
          orderCode: result.order.orderCode,
          customerName: formData.customerName,
          customerPhone: formData.customerPhone,
        });
        if (!rpcRes.ok && !rpcRes.skipped && rpcRes.error) {
          throw new Error(rpcRes.error);
        }

        // 4. Đồng bộ đơn hàng + tồn kho đã trừ lên Supabase
        const [realtimeCreated] = await Promise.all([
          submitRealtimeOrder({
            id: result.order.id,
            orderCode: result.order.orderCode,
            customerName: formData.customerName,
            customerPhone: formData.customerPhone,
            customerAddress: formData.customerAddress,
            customerNote: formData.note,
            cartItems: cart.map((c) => ({ product: c.product, qty: c.quantity })),
            totalAmount: result.order.totalAmount,
          }),
          upsertSiteContentPatch({ products: result.products }),
          upsertProductPricingRows(result.products),
        ]);

        const mergedOrder: Order = {
          ...result.order,
          id: realtimeCreated.id,
          orderCode: realtimeCreated.order_code,
        };
        setOrders(result.orders);
        setProducts(result.products);
        recordOrderInventoryLedgerState(toValidOrderUuid(realtimeCreated.id), 'PENDING');
        setCart([]);
        try {
          const cleanCustomerPhone = formData.customerPhone.trim();
          window.localStorage.setItem(CUSTOMER_TRACK_PHONE_KEY, cleanCustomerPhone);
          rememberCustomerOrderIdentity(cleanCustomerPhone, realtimeCreated.order_code);
          window.dispatchEvent(
            new CustomEvent<string>(CUSTOMER_PHONE_EVENT, { detail: cleanCustomerPhone })
          );
        } catch {
          // ignore storage errors
        }
        showToast(`Đặt hàng thành công! Mã đơn của bạn: #${realtimeCreated.order_code}`);
        return mergedOrder;
      } catch (err) {
        // 5. ROLLBACK toàn bộ nếu có bất kỳ lỗi nào trong quá trình đặt hàng
        if (createdOrderId) {
          await orderService.remove(createdOrderId);
        }
        productService.syncFromCloud(rollbackProducts);
        setProducts(rollbackProducts);
        throw err instanceof Error
          ? err
          : new Error('Giao dịch đặt hàng thất bại và đã được hoàn tác an toàn.');
      }
    },
    [cart, products, submitRealtimeOrder, showToast]
  );

  // Cho phép Admin đã đăng nhập (hoặc mở qua ?edit=1 / ?admin=1) cập nhật trạng thái đơn hàng
  const canManageOrders = useMemo(() => {
    if (session.authenticated) return true;
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('edit') === '1' || params.get('admin') === '1';
  }, [session.authenticated]);

  const findFallbackOrder = useCallback(
    (orderId: string) => {
      const validId = toValidOrderUuid(orderId);
      const fromRealtime = realtimeOrders.find(
        (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
      );
      if (fromRealtime) return fromRealtime;
      const fromLocal = orders.find(
        (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
      );
      if (!fromLocal) return undefined;
      return {
        id: toValidOrderUuid(fromLocal.id),
        order_code: fromLocal.orderCode,
        customer_name: fromLocal.customerName,
        customer_phone: fromLocal.customerPhone,
        customer_address: fromLocal.customerAddress,
        customer_note: fromLocal.note,
        items: fromLocal.items.map((it) => ({
          id: it.productId,
          name: it.productName,
          packaging: it.packaging,
          price: it.unitPrice,
          qty: it.quantity,
          subtotal: it.unitPrice * it.quantity,
        })),
        total_amount: fromLocal.totalAmount,
        status: appStatusToRealtimeStatus(fromLocal.status),
        tracking_code: fromLocal.trackingCode || null,
        shipping_carrier: fromLocal.shippingCarrier || null,
        created_at: fromLocal.createdAt,
        updated_at: fromLocal.updatedAt || fromLocal.createdAt,
      };
    },
    [realtimeOrders, orders]
  );

  // Khóa chống bấm đúp theo từng mã đơn hàng (ngăn chạy song song 2 lần hủy/hoàn thành cùng 1 đơn)
  const inFlightOrderTransitionsRef = useRef<Set<string>>(new Set());

  // Đồng bộ tồn kho (stock >= 0) và lượt bán thực tế (sold_count >= 0) theo vòng đời đơn: PENDING / COMPLETED / CANCELLED
  // Áp dụng cơ chế kiểm tra trạng thái nguồn (authoritative ledger + cancel_order_safely RPC) để KHÔNG BAO GIỜ cộng kho / trừ lượt bán 2 lần
  const syncInventoryOnOrderStatusTransition = useCallback(
    async (
      orderId: string,
      prevStatusRaw: string | undefined,
      nextStatusRaw: string
    ): Promise<{ applied: boolean; skippedDuplicate?: boolean }> => {
      const validId = toValidOrderUuid(orderId);
      if (inFlightOrderTransitionsRef.current.has(validId)) {
        return { applied: false, skippedDuplicate: true };
      }
      inFlightOrderTransitionsRef.current.add(validId);

      const rollbackProducts = products;
      const authoritativePrev = getAuthoritativeOrderInventoryState(validId, prevStatusRaw);
      const nextLifecycle = toOrderLifecycleState(nextStatusRaw);

      try {
        // Nếu trạng thái đích trùng với trạng thái kho đã hạch toán trước đó -> bỏ qua ngay (tránh cộng kho 2 lần!)
        if (authoritativePrev === nextLifecycle) {
          return { applied: false, skippedDuplicate: true };
        }

        // Nếu chuyển sang CANCELLED và Supabase đã cài RPC cancel_order_safely -> chạy kiểm tra WHERE status = prev_status ở tầng DB trước
        if (nextLifecycle === 'CANCELLED') {
          const rpcCancel = await tryInvokeSupabaseCancelOrderRpc(getSupabaseClient(), validId);
          if (rpcCancel.alreadyCancelled) {
            recordOrderInventoryLedgerState(validId, 'CANCELLED');
            return { applied: false, skippedDuplicate: true };
          }
          if (!rpcCancel.ok && !rpcCancel.skipped && rpcCancel.error) {
            throw new Error(rpcCancel.error);
          }
        }

        const rtOrder = realtimeOrders.find(
          (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
        );
        const localOrder = orders.find(
          (o) => o.id === orderId || toValidOrderUuid(o.id) === validId
        );
        const lineItems = extractOrderLineItems(rtOrder || localOrder);
        if (lineItems.length === 0) {
          recordOrderInventoryLedgerState(validId, nextLifecycle);
          return { applied: false };
        }

        const { products: nextProducts, changed } = applyOrderStatusTransitionToProducts(
          products,
          lineItems,
          authoritativePrev,
          nextLifecycle
        );
        if (!changed) {
          recordOrderInventoryLedgerState(validId, nextLifecycle);
          return { applied: false };
        }

        // Ghi nhận sổ đối chiếu NGAY trước khi lưu để chặn mọi thao tác trùng lặp
        recordOrderInventoryLedgerState(validId, nextLifecycle);
        productService.syncFromCloud(nextProducts);
        setProducts(nextProducts);
        await Promise.all([
          upsertSiteContentPatch({ products: nextProducts }),
          upsertProductPricingRows(nextProducts),
        ]);
        return { applied: true };
      } catch (err) {
        // Hoàn tác tồn kho & sổ đối chiếu nếu có lỗi
        recordOrderInventoryLedgerState(validId, authoritativePrev);
        productService.syncFromCloud(rollbackProducts);
        setProducts(rollbackProducts);
        throw err;
      } finally {
        inFlightOrderTransitionsRef.current.delete(validId);
      }
    },
    [realtimeOrders, orders, products]
  );

  const dispatchCompletedOrderReviewNotification = useCallback(
    async (orderId: string, fallback: ReturnType<typeof findFallbackOrder>) => {
      const orderRecord = (fallback ||
        orders.find((o) => o.id === orderId)) as unknown as Record<string, unknown> | undefined;
      if (!orderRecord) return;
      const lineItems = extractOrderLineItems({
        items: orderRecord.items as Array<Record<string, unknown>> | undefined,
        items_summary: String(orderRecord.items_summary ?? ''),
      });
      const productNames =
        lineItems.map((i) => i.productName).filter(Boolean).join(', ') ||
        String(orderRecord.items_summary || 'Nông sản sạch Hạt Lành Tràng Xá');
      const firstProductId = lineItems[0]?.productId || products[0]?.id;
      const noteText = String(orderRecord.customer_note ?? orderRecord.note ?? '');
      const emailFromNote = noteText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] || '';
      const customerEmail = String(
        orderRecord.customer_email ?? orderRecord.email ?? emailFromNote
      ).trim();
      const fcmToken = String(orderRecord.fcm_token ?? orderRecord.fcmToken ?? '').trim();
      const orderCode = String(orderRecord.order_code ?? orderRecord.orderCode ?? orderId);
      const customerName = String(
        orderRecord.customer_name ?? orderRecord.customerName ?? 'Quý khách'
      );
      const customerPhone = String(
        orderRecord.customer_phone ?? orderRecord.customerPhone ?? ''
      );

      if (!customerEmail && !fcmToken) return;

      const notifyRes = await triggerRealTimeReviewRequest({
        orderId: orderCode,
        customerName,
        customerEmail: customerEmail || undefined,
        fcmToken: fcmToken || undefined,
        customerPhone: customerPhone || undefined,
        productId: firstProductId,
        productNames,
      });

      if (notifyRes.pushSent || notifyRes.emailSent) {
        const sentVia = [
          notifyRes.pushSent ? 'Push' : '',
          notifyRes.emailSent ? 'Email' : '',
        ]
          .filter(Boolean)
          .join(' & ');
        showToast(`📩 Đã gửi thông báo mời đánh giá đơn #${orderCode} qua ${sentVia}!`);
      }
    },
    [orders, products, showToast]
  );

  // Admin Handlers
  const handleUpdateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!canManageOrders) return;
      const validId = toValidOrderUuid(orderId);
      if (inFlightOrderTransitionsRef.current.has(validId)) return;

      const fallback = findFallbackOrder(orderId);
      const rtStatus = appStatusToRealtimeStatus(status);
      const codeLabel = fallback?.order_code ? ` #${fallback.order_code}` : '';

      try {
        const invRes = await syncInventoryOnOrderStatusTransition(
          orderId,
          fallback?.status,
          rtStatus
        );
        await changeRealtimeOrderStatus(orderId, rtStatus, fallback);
        const nextOrders = await orderService.updateStatus(orderId, status);
        setOrders(nextOrders);
        showToast(
          invRes.skippedDuplicate
            ? `Đơn${codeLabel} đã ở trạng thái "${rtStatus}" (đã chống cộng kho trùng lặp).`
            : `✅ Đã chuyển đơn${codeLabel} sang "${rtStatus}" (Tồn kho & lượt bán đã đồng bộ)`
        );
        if (!invRes.skippedDuplicate && toOrderLifecycleState(rtStatus) === 'COMPLETED') {
          void dispatchCompletedOrderReviewNotification(orderId, fallback);
        }
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : `Không thể cập nhật đơn${codeLabel} — tồn kho đã được hoàn tác an toàn.`
        );
      }
    },
    [
      canManageOrders,
      findFallbackOrder,
      changeRealtimeOrderStatus,
      syncInventoryOnOrderStatusTransition,
      dispatchCompletedOrderReviewNotification,
      showToast,
    ]
  );

  const handleChangeRealtimeStatus = useCallback(
    async (orderId: string, status: RealtimeOrderStatus) => {
      if (!canManageOrders) return;
      const validId = toValidOrderUuid(orderId);
      if (inFlightOrderTransitionsRef.current.has(validId)) return;

      const fallback = findFallbackOrder(orderId);
      const codeLabel = fallback?.order_code ? ` #${fallback.order_code}` : '';

      try {
        const invRes = await syncInventoryOnOrderStatusTransition(
          orderId,
          fallback?.status,
          status
        );
        await changeRealtimeOrderStatus(orderId, status, fallback);
        const nextOrders = await orderService.updateStatus(
          orderId,
          realtimeStatusToAppStatus(status)
        );
        setOrders(nextOrders);
        showToast(
          invRes.skippedDuplicate
            ? `Đơn${codeLabel} đã ở trạng thái "${status}" (đã chống cộng kho trùng lặp).`
            : `✅ Đã chuyển đơn${codeLabel} sang "${status}" (Tồn kho & lượt bán đã đồng bộ)`
        );
        if (!invRes.skippedDuplicate && toOrderLifecycleState(status) === 'COMPLETED') {
          void dispatchCompletedOrderReviewNotification(orderId, fallback);
        }
      } catch (err) {
        showToast(
          err instanceof Error
            ? err.message
            : `Không thể cập nhật đơn${codeLabel} — tồn kho đã được hoàn tác an toàn.`
        );
      }
    },
    [
      canManageOrders,
      findFallbackOrder,
      changeRealtimeOrderStatus,
      syncInventoryOnOrderStatusTransition,
      dispatchCompletedOrderReviewNotification,
      showToast,
    ]
  );

  const handleSaveTrackingCode = useCallback(
    async (
      orderId: string,
      trackingCode: string,
      shippingCarrier = 'Viettel Post'
    ) => {
      if (!canManageOrders) return;
      const cleanCode = trackingCode.trim();
      if (!cleanCode) return;
      const fallback = findFallbackOrder(orderId);
      await saveRealtimeTrackingCode(orderId, cleanCode, shippingCarrier, fallback);
      const nextOrders = await orderService.updateTracking(
        orderId,
        cleanCode,
        shippingCarrier
      );
      setOrders(nextOrders);
      const codeLabel = fallback?.order_code ? ` #${fallback.order_code}` : '';
      showToast(
        `🚚 Đã lưu mã VTP "${cleanCode}" & báo cho khách hàng${codeLabel}`
      );
    },
    [canManageOrders, findFallbackOrder, saveRealtimeTrackingCode, showToast]
  );

  const handleCreateManualOrder = useCallback(
    async (input: CreateOrderInput) => {
      if (!session.authenticated) return;
      const rollbackProducts = products;
      const targetLifecycle = toOrderLifecycleState(input.initialStatus || 'new');
      const txPreview = executeAtomicOrderInventoryTransaction(
        products,
        input.items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
        })),
        targetLifecycle
      );
      if (!txPreview.success) {
        showToast(txPreview.message);
        return;
      }

      let createdOrderId = '';
      try {
        const result = await orderService.create(input);
        createdOrderId = result.order.id;

        const rpcRes = await tryInvokeSupabaseAtomicOrderRpc(getSupabaseClient(), {
          items: input.items.map((it) => ({ productId: it.productId, quantity: it.quantity })),
          status: targetLifecycle,
          orderUuid: result.order.id,
          orderCode: result.order.orderCode,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
        });
        if (!rpcRes.ok && !rpcRes.skipped && rpcRes.error) {
          throw new Error(rpcRes.error);
        }

        const [realtimeCreated] = await Promise.all([
          submitRealtimeOrder({
            id: result.order.id,
            orderCode: result.order.orderCode,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            customerAddress: input.customerAddress,
            customerNote: input.note,
            cartItems: input.items.map((it) => ({
              product: {
                id: it.productId,
                name: it.productName,
                packaging: it.packaging,
                price: it.unitPrice,
              },
              qty: it.quantity,
            })),
            totalAmount: result.order.totalAmount,
          }),
          upsertSiteContentPatch({ products: result.products }),
          upsertProductPricingRows(result.products),
        ]);
        setOrders(result.orders);
        setProducts(result.products);
        recordOrderInventoryLedgerState(toValidOrderUuid(realtimeCreated.id), targetLifecycle);
        showToast(
          targetLifecycle === 'COMPLETED'
            ? `✅ Bán hàng thành công #${realtimeCreated.order_code} — đã trừ kho & cộng lượt bán!`
            : `Đã tạo đơn hàng #${realtimeCreated.order_code} & giữ hàng trong kho.`
        );
      } catch (err) {
        if (createdOrderId) {
          await orderService.remove(createdOrderId);
        }
        productService.syncFromCloud(rollbackProducts);
        setProducts(rollbackProducts);
        showToast(
          err instanceof Error
            ? err.message
            : 'Không thể tạo đơn hàng — tồn kho đã được hoàn tác an toàn.'
        );
      }
    },
    [session.authenticated, products, submitRealtimeOrder, showToast]
  );

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      if (!session.authenticated) return;
      const fallback = findFallbackOrder(orderId);
      // Nếu xóa đơn đang ở trạng thái PENDING (đang giữ hàng), hoàn lại tồn kho trước khi xóa
      if (fallback && toOrderLifecycleState(fallback.status) === 'PENDING') {
        await syncInventoryOnOrderStatusTransition(orderId, fallback.status, 'CANCELLED');
      }
      await removeRealtimeOrder(orderId);
      const nextOrders = await orderService.remove(orderId);
      setOrders(nextOrders);
      showToast('Đã xóa đơn hàng & đồng bộ tồn kho.');
    },
    [
      session.authenticated,
      findFallbackOrder,
      syncInventoryOnOrderStatusTransition,
      removeRealtimeOrder,
      showToast,
    ]
  );

  const handleAdjustMaterial = useCallback(
    async (id: string, delta: number) => {
      if (!session.authenticated) return;
      const nextMaterials = await inventoryService.adjustQuantity(id, delta);
      setMaterials(nextMaterials);
    },
    [session.authenticated]
  );

  const handleRestockMaterial = useCallback(
    async (id: string, addedQty: number, newUnitCost?: number) => {
      if (!session.authenticated) return;
      const nextMaterials = await inventoryService.restock(id, addedQty, newUnitCost);
      setMaterials(nextMaterials);
      showToast('Đã cập nhật tồn kho nguyên liệu.');
    },
    [session.authenticated, showToast]
  );

  const handleRecordBatch = useCallback(
    async (input: RecordBatchInput) => {
      if (!session.authenticated) {
        throw new Error('Chỉ tài khoản Admin mới được ghi nhận mẻ sản xuất.');
      }
      const result = await batchService.recordProductionBatch(input);
      setBatches(result.batches);
      setMaterials(result.materials);
      setProducts(result.products);
      setSelectedBatchCode(result.batch.batchCode);
      const cloudRes = await upsertSiteContentPatch({
        batches: result.batches,
        products: result.products,
      });
      showToast(
        cloudRes.ok
          ? CLOUD_SAVED_TOAST
          : `Đã lưu mẻ ${result.batch.batchCode} và cập nhật kho tự động.`
      );
      return result.batch;
    },
    [session.authenticated, showToast]
  );

  const handleCreateProduct = useCallback(
    async (payload: Omit<Product, 'id'>) => {
      if (!session.authenticated) {
        showToast('Chỉ tài khoản Admin mới được thêm sản phẩm & đặt giá.');
        return;
      }
      const cleanRating = normalizeProductRating(payload.rating);
      const cleanSold = Math.max(
        0,
        Math.round(Number(payload.soldCount ?? payload.sold_count ?? 0) || 0)
      );
      const nextProducts = await productService.create({
        ...payload,
        rating: cleanRating,
        soldCount: cleanSold,
        sold_count: cleanSold,
      });
      setProducts(nextProducts);
      const [cloudRes, pricingRes] = await Promise.all([
        upsertSiteContentPatch({ products: nextProducts }),
        upsertProductPricingRows(nextProducts),
      ]);
      showToast(
        cloudRes.ok || pricingRes.ok
          ? CLOUD_SAVED_TOAST
          : 'Đã thêm sản phẩm & bảo lưu cục bộ (chưa đồng bộ đám mây).'
      );
    },
    [session.authenticated, showToast]
  );

  const handleUpdateProduct = useCallback(
    async (id: string, patch: Partial<Product>) => {
      if (!session.authenticated) {
        showToast('Chỉ tài khoản Admin mới được sửa tên & giá sản phẩm.');
        return;
      }
      const normalizedPatch: Partial<Product> = { ...patch };
      if (patch.rating !== undefined) {
        normalizedPatch.rating = normalizeProductRating(patch.rating);
      }
      if (patch.soldCount !== undefined || patch.sold_count !== undefined) {
        const cleanSold = Math.max(
          0,
          Math.round(Number(patch.soldCount ?? patch.sold_count ?? 0) || 0)
        );
        normalizedPatch.soldCount = cleanSold;
        normalizedPatch.sold_count = cleanSold;
      }
      const nextProducts = await productService.update(id, normalizedPatch);
      setProducts(nextProducts);
      const [cloudRes, pricingRes] = await Promise.all([
        upsertSiteContentPatch({ products: nextProducts }),
        upsertProductPricingRows(nextProducts),
      ]);
      showToast(
        cloudRes.ok || pricingRes.ok
          ? CLOUD_SAVED_TOAST
          : 'Đã cập nhật sản phẩm cục bộ (chưa đồng bộ đám mây).'
      );
    },
    [session.authenticated, showToast]
  );

  const handleDeleteProduct = useCallback(
    async (id: string) => {
      if (!session.authenticated) return;
      const nextProducts = await productService.remove(id);
      setProducts(nextProducts);
      const [cloudRes] = await Promise.all([
        upsertSiteContentPatch({ products: nextProducts }),
        deleteProductPricingRow(id),
      ]);
      showToast(cloudRes.ok ? CLOUD_SAVED_TOAST : 'Đã xóa sản phẩm khỏi hệ thống.');
    },
    [session.authenticated, showToast]
  );

  const handleSubmitProductReview = useCallback(
    async (review: ProductReview): Promise<{ ok: boolean; error?: string }> => {
      // Kiểm tra chống đánh giá trùng trên cùng 1 đơn hàng + sản phẩm
      if (
        review.orderId &&
        productReviews.some(
          (r) => r.orderId === review.orderId && r.productId === review.productId
        )
      ) {
        return { ok: false, error: 'Đơn hàng này đã gửi đánh giá cho sản phẩm này rồi!' };
      }

      const sbRes = await submitProductReviewToSupabase(getSupabaseClient(), review);
      if (!sbRes.ok && !sbRes.skipped && sbRes.error) {
        return { ok: false, error: sbRes.error };
      }

      const nextReviews = mergeProductReviews([review], productReviews);
      setProductReviews(nextReviews);
      saveProductReviewsLocal(nextReviews);

      const newSummary = computeProductReviewSummary(nextReviews, review.productId);
      const nextProducts = products.map((p) =>
        p.id === review.productId ? { ...p, rating: newSummary.averageRating } : p
      );
      productService.syncFromCloud(nextProducts);
      setProducts(nextProducts);

      await upsertSiteContentPatch({
        productReviews: nextReviews,
        products: nextProducts,
      });
      showToast('⭐ Cảm ơn bạn đã đánh giá! Điểm sao sản phẩm đã được đồng bộ.');
      return { ok: true };
    },
    [productReviews, products, showToast]
  );

  const handleDeleteProductReview = useCallback(
    async (reviewId: string) => {
      if (!session.authenticated) return;
      const target = productReviews.find((r) => r.id === reviewId);
      const nextReviews = productReviews.filter((r) => r.id !== reviewId);
      setProductReviews(nextReviews);
      saveProductReviewsLocal(nextReviews);

      let nextProducts = products;
      if (target) {
        const recalculated = computeProductReviewSummary(nextReviews, target.productId, 5.0);
        nextProducts = products.map((p) =>
          p.id === target.productId ? { ...p, rating: recalculated.averageRating } : p
        );
        productService.syncFromCloud(nextProducts);
        setProducts(nextProducts);
      }

      await Promise.all([
        deleteProductReviewFromSupabase(getSupabaseClient(), reviewId),
        upsertSiteContentPatch({ productReviews: nextReviews, products: nextProducts }),
      ]);
      showToast('Đã xóa đánh giá & cập nhật lại điểm sao trung bình.');
    },
    [session.authenticated, productReviews, products, showToast]
  );

  const handleSaveFinanceSettings = useCallback(
    async (input: ProjectFinanceSettings) => {
      if (!session.authenticated) return;
      const res = await upsertProjectFinance(input);
      setFinanceSettings(res.settings);
      const totalCap = res.settings.initialCapital + res.settings.extraCost;
      showToast(
        res.ok
          ? `✅ Đã lưu thiết lập vốn (Tổng vốn ${totalCap.toLocaleString('vi-VN')} đ) lên Supabase!`
          : `Đã lưu cục bộ (Tổng vốn ${totalCap.toLocaleString('vi-VN')} đ) — kiểm tra kết nối Supabase.`
      );
    },
    [session.authenticated, showToast]
  );

  const handleSyncPricingTable = useCallback(async () => {
    if (!session.authenticated) return;
    const [pricingRes, siteRes] = await Promise.all([
      upsertProductPricingRows(products),
      upsertSiteContentPatch({ products }),
    ]);
    showToast(
      pricingRes.ok
        ? '✅ Đã đồng bộ toàn bộ giá bán, giá vốn & tồn kho lên bảng product_pricing (Supabase)!'
        : siteRes.ok
          ? 'Đã đồng bộ qua site_content — hãy chạy SQL tạo bảng product_pricing trên Supabase để lưu bảng riêng.'
          : 'Không thể đồng bộ bảng giá lúc này. Vui lòng kiểm tra kết nối Supabase.'
    );
  }, [session.authenticated, products, showToast]);

  const handleResetDemoData = useCallback(async () => {
    if (!session.authenticated) return;
    const data = await appStorageService.resetDemoData();
    setProducts(data.products);
    setOrders(data.orders);
    setMaterials(data.materials);
    setBatches(data.batches);
    setCart([]);
    const cloudRes = await upsertSiteContentPatch({
      products: data.products,
      batches: data.batches,
    });
    showToast(
      cloudRes.ok
        ? CLOUD_SAVED_TOAST
        : 'Đã khôi phục dữ liệu mẫu (giữ nguyên tên & giá đã bảo lưu).'
    );
  }, [session.authenticated, showToast]);

  const handleExportStandaloneHtml = useCallback(async () => {
    if (exportingHtml) return;
    setExportingHtml(true);
    showToast('Đang xuất file index.html hoàn chỉnh (nhúng toàn bộ giao diện, ảnh & dữ liệu)...');
    try {
      await exportStandaloneHtml({ products, batches });
      showToast('Đã xuất file index.html hoàn chỉnh với đầy đủ tất cả các phần đã thiết kế!');
    } catch {
      showToast('Không thể xuất file HTML lúc này. Vui lòng thử lại.');
    } finally {
      setExportingHtml(false);
    }
  }, [exportingHtml, products, batches, showToast]);

  const handleSyncSupabaseNow = useCallback(async () => {
    showToast('⚡ Đang đồng bộ dữ liệu & đơn hàng trực tiếp từ Supabase...');
    await refreshRealtimeOrders(false);
    const synced = await loadOrSeedSiteContent(() => ({
      hotline,
      products,
      batches,
    }));
    if (Array.isArray(synced.products) && synced.products.length > 0) {
      const normalizedProducts = productService.syncFromCloud(synced.products);
      setProducts(normalizedProducts);
    }
    if (Array.isArray(synced.batches) && synced.batches.length > 0) {
      const normalizedBatches = batchService.syncFromCloud(synced.batches);
      setBatches(normalizedBatches);
    }
    if (synced.hotline) {
      setHotline(synced.hotline);
    }
    showToast('✅ Đã kết nối & đồng bộ mới nhất từ Supabase!');
  }, [refreshRealtimeOrders, hotline, products, batches, showToast]);

  const handleSelectNav = useCallback(
    (nav: StorefrontNav) => {
      setActiveNav(nav);
      if (nav === 'home') setMobileTab('home');
      else if (nav === 'products') setMobileTab('products');
      else if (nav === 'map') {
        setMobileExploreSubTab('map');
        setMobileTab('explore');
      } else if (nav === 'story' || nav === 'pitch' || nav === 'brandhub') {
        setMobileExploreSubTab('story');
        setMobileTab('explore');
      } else if (nav === 'passport' || nav === 'qr') {
        setMobileExploreSubTab('passport');
        setMobileTab('explore');
      } else if (nav === 'evidence') {
        setMobileJourneySubTab('evidence');
        setMobileTab('journey');
      } else if (nav === 'makers') {
        setMobileJourneySubTab('members');
        setMobileTab('journey');
      }
      if (showAdminPanel) {
        setAdminPanelRoute(false);
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [showAdminPanel, setAdminPanelRoute]
  );

  const handleInspectBatchFromModal = useCallback((batchCode: string) => {
    setSelectedBatchCode(batchCode);
    setActiveNav('passport');
    setMobileExploreSubTab('passport');
    setMobileTab('explore');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleUpdateMakerPhoto = useCallback(
    async (makerId: string, photoUrl: string) => {
      const nextMakers = await seedMakerService.updatePhoto(makerId, photoUrl);
      setSeedMakers(nextMakers);
      if (photoUrl) {
        showToast('Đã chèn ảnh thông tin người gieo hạt!');
      } else {
        showToast('Đã xóa ảnh thông tin.');
      }
    },
    [showToast]
  );

  // Đồng bộ giỏ hàng luôn theo đúng tên & giá mới nhất đã được Admin bảo lưu
  const syncedCart = useMemo(
    () =>
      cart.map((item) => {
        const liveProduct = products.find((p) => p.id === item.product.id);
        return liveProduct ? { ...item, product: liveProduct } : item;
      }),
    [cart, products]
  );

  const cartCount = useMemo(
    () => syncedCart.reduce((sum, item) => sum + item.quantity, 0),
    [syncedCart]
  );

  // Gộp đơn hàng Realtime (Supabase project_orders + hltx_orders_v1) với đơn mẫu cũ để Admin xem trọn vẹn
  const combinedOrders = useMemo(() => {
    const realtimeMapped = realtimeOrders.map(mapRealtimeOrderToAppOrder);
    const seen = new Set(
      realtimeMapped.map((o) => `${o.customerPhone}|${o.totalAmount}|${o.createdAt.slice(0, 16)}`)
    );
    const legacy = orders.filter(
      (o) => !seen.has(`${o.customerPhone}|${o.totalAmount}|${o.createdAt.slice(0, 16)}`)
    );
    return [...realtimeMapped, ...legacy];
  }, [realtimeOrders, orders]);

  const realtimeModalOrders = useMemo(() => {
    if (realtimeOrders.length > 0) return realtimeOrders;
    return orders.map((o) => ({
      id: toValidOrderUuid(o.id),
      order_code: o.orderCode,
      customer_name: o.customerName,
      customer_phone: o.customerPhone,
      customer_address: o.customerAddress,
      customer_note: o.note,
      items: o.items.map((it) => ({
        id: it.productId,
        name: it.productName,
        packaging: it.packaging,
        price: it.unitPrice,
        qty: it.quantity,
        subtotal: it.unitPrice * it.quantity,
      })),
      total_amount: o.totalAmount,
      status: appStatusToRealtimeStatus(o.status),
      tracking_code: o.trackingCode || null,
      shipping_carrier: o.shippingCarrier || null,
      created_at: o.createdAt,
      updated_at: o.updatedAt || o.createdAt,
    }));
  }, [realtimeOrders, orders]);

  const pendingOrderCount = useMemo(
    () => realtimeModalOrders.filter((o) => isPendingOrderStatus(String(o.status))).length,
    [realtimeModalOrders]
  );

  const lowStockCount = useMemo(
    () => materials.filter((m) => m.quantity <= m.minThreshold).length,
    [materials]
  );

  const pageBackgroundLayer = (
    /* Lớp ảnh nền phong cảnh sống động nhẹ nhàng toàn trang */
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      {/* Nền đồi bậc thang & nông sản Tràng Xá chuyển động nhịp thở êm dịu */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-50 hl-bg-drift"
        style={{
          backgroundImage: `url('${PAGE_BACKGROUND_IMAGE}')`,
        }}
      />

      {/* Lớp chuyển động nhẹ vùng người dân thu hoạch trên ruộng bậc thang bên phải */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-45 hl-bg-farmers-sway"
        style={{
          backgroundImage: `url('${PAGE_BACKGROUND_IMAGE}')`,
          WebkitMaskImage:
            'radial-gradient(ellipse 28% 24% at 75% 49%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 28% 24% at 75% 49%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
        }}
      />

      {/* Lớp sóng gió nhẹ vùng người dân & ruộng bậc thang bên trái */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-45 hl-bg-terrace-breeze"
        style={{
          backgroundImage: `url('${PAGE_BACKGROUND_IMAGE}')`,
          WebkitMaskImage:
            'radial-gradient(ellipse 32% 24% at 28% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 32% 24% at 28% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
        }}
      />

      {/* Lớp lá cây & bông lúa tiền cảnh đung đưa nhẹ theo gió */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-40 hl-bg-foliage-sway"
        style={{
          backgroundImage: `url('${PAGE_BACKGROUND_IMAGE}')`,
          WebkitMaskImage:
            'radial-gradient(ellipse 46% 24% at 80% 82%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 58%, transparent 100%)',
          maskImage:
            'radial-gradient(ellipse 46% 24% at 80% 82%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 58%, transparent 100%)',
        }}
      />

      {/* Ánh nắng sớm dịu nhẹ từ góc trên trái */}
      <div
        className="absolute -top-24 -left-24 w-[65vw] h-[55vh] rounded-full hl-bg-sunray"
        style={{
          background:
            'radial-gradient(circle at 25% 25%, rgba(254, 249, 195, 0.55) 0%, rgba(253, 230, 138, 0.22) 40%, transparent 72%)',
        }}
      />

      {/* Mây sương núi cao trôi chậm ngang bầu trời Tràng Xá */}
      <div
        className="absolute top-[4%] -left-[12%] w-[62vw] h-[22vh] rounded-full blur-2xl hl-bg-cloud-1"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,255,255,0.52) 0%, rgba(236,253,245,0.2) 55%, transparent 78%)',
        }}
      />
      <div
        className="absolute top-[11%] right-[-10%] w-[58vw] h-[20vh] rounded-full blur-2xl hl-bg-cloud-2"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(255,253,247,0.46) 0%, rgba(220,252,231,0.18) 55%, transparent 78%)',
        }}
      />

      {/* Vài cánh chim nhỏ chao lượn nhẹ trên bầu trời sương sớm */}
      <svg
        className="absolute top-[13%] left-0 w-7 h-4 text-[#1E3A24]/45 hl-bg-bird-1"
        viewBox="0 0 36 16"
        fill="none"
      >
        <path
          className="hl-bg-wing"
          d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      <svg
        className="absolute top-[17%] left-0 w-5 h-3 text-[#1E3A24]/35 hl-bg-bird-2"
        viewBox="0 0 36 16"
        fill="none"
      >
        <path
          className="hl-bg-wing"
          d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ animationDelay: '0.35s' }}
        />
      </svg>
      <svg
        className="absolute top-[9%] left-0 w-6 h-3.5 text-[#1E3A24]/30 hl-bg-bird-3"
        viewBox="0 0 36 16"
        fill="none"
      >
        <path
          className="hl-bg-wing"
          d="M2 11 C7 3, 13 3, 18 9 C23 3, 29 3, 34 11"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          style={{ animationDelay: '0.65s' }}
        />
      </svg>

      {/* Vài hạt nắng & chiếc lá nhỏ bay nhẹ trong gió núi */}
      {[
        { left: '14%', top: '42%', size: 7, color: 'rgba(250, 204, 21, 0.55)', delay: '0s', dur: '13s', leaf: false },
        { left: '29%', top: '58%', size: 9, color: 'rgba(34, 197, 94, 0.42)', delay: '2.5s', dur: '15s', leaf: true },
        { left: '54%', top: '46%', size: 6, color: 'rgba(253, 224, 71, 0.52)', delay: '5s', dur: '14s', leaf: false },
        { left: '72%', top: '52%', size: 9, color: 'rgba(22, 163, 74, 0.42)', delay: '1.5s', dur: '16s', leaf: true },
        { left: '84%', top: '40%', size: 7, color: 'rgba(250, 204, 21, 0.48)', delay: '6.5s', dur: '12.5s', leaf: false },
        { left: '42%', top: '70%', size: 8, color: 'rgba(74, 222, 128, 0.4)', delay: '4s', dur: '15.5s', leaf: true },
      ].map((mote, idx) => (
        <span
          key={idx}
          className="absolute hl-bg-mote"
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: mote.leaf ? `${Math.round(mote.size * 0.62)}px` : `${mote.size}px`,
            borderRadius: mote.leaf ? '70% 10% 70% 10%' : '9999px',
            backgroundColor: mote.color,
            boxShadow: mote.leaf ? 'none' : '0 0 8px rgba(254, 240, 138, 0.65)',
            animationDelay: mote.delay,
            animationDuration: mote.dur,
          }}
        />
      ))}

      {/* Lớp phủ dịu mắt tông xanh lá mạ - kem giúp nổi bật chữ và thẻ sản phẩm */}
      <div className="absolute inset-0 bg-gradient-to-b from-lime-50/30 via-white/25 to-emerald-50/35" />
    </div>
  );

  if (loading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6">
        {pageBackgroundLayer}
        <div className="relative z-10 text-center space-y-2 bg-white/90 backdrop-blur-sm px-6 py-4 rounded-2xl border border-emerald-200/80 shadow-xs">
          <p className="font-display text-xl font-bold text-[#2E7D32]">HẠT LÀNH TRÀNG XÁ</p>
          <p className="text-xs text-[#526355]">Đang tải dữ liệu gian hàng...</p>
        </div>
      </div>
    );
  }

  const toastBanner = toastMessage ? (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 right-3 sm:right-5 left-3 sm:left-auto z-50 bg-[#1E5622] text-white px-4 py-3 rounded-xl shadow-xl border border-[#2E7D32] flex items-center gap-2.5 max-w-sm ml-auto"
    >
      <CheckCircle2 className="w-4 h-4 text-[#E8F5E9] shrink-0" />
      <p className="text-xs font-semibold leading-snug">{toastMessage}</p>
    </div>
  ) : null;

  const adminRealtimeOverlays = session.authenticated ? (
    <>
      <RealtimeOrderAlertBanner
        order={newOrderAlert}
        onDismiss={() => setNewOrderAlert(null)}
        onOpenOrders={() => setOrdersModalOpen(true)}
      />
      <AdminOrdersModal
        open={ordersModalOpen}
        orders={realtimeModalOrders}
        isSyncing={isSyncingOrders}
        supabaseConnected={Boolean(supabase)}
        onClose={() => setOrdersModalOpen(false)}
        onRefresh={() => {
          refreshRealtimeOrders(false);
        }}
        onChangeStatus={handleChangeRealtimeStatus}
        onSaveTrackingCode={handleSaveTrackingCode}
        onRemoveOrder={handleDeleteOrder}
        showToast={showToast}
      />
    </>
  ) : null;

  // Case 1: Authenticated Admin Dashboard
  if (showAdminPanel && session.authenticated) {
    return (
      <>
        {toastBanner}
        {adminRealtimeOverlays}
        <AdminLayout
          activeTab={adminTab}
          adminName={session.displayName}
          onChangeTab={setAdminTab}
          onExitAdmin={() => setAdminPanelRoute(false)}
          onLogout={handleLogout}
          onResetDemo={handleResetDemoData}
          onExportHtml={handleExportStandaloneHtml}
          isExportingHtml={exportingHtml}
          onOpenOrdersModal={() => setOrdersModalOpen(true)}
          pendingOrderCount={pendingOrderCount}
          lowStockCount={lowStockCount}
        >
          {adminTab === 'overview' && (
            <OverviewTab
              orders={combinedOrders}
              batches={batches}
              materials={materials}
              products={products}
              onNavigateTab={setAdminTab}
            />
          )}

          {adminTab === 'orders' && (
            <OrdersTab
              orders={combinedOrders}
              products={products}
              onUpdateStatus={handleUpdateOrderStatus}
              onSaveTrackingCode={handleSaveTrackingCode}
              onCreateManualOrder={handleCreateManualOrder}
              onDeleteOrder={handleDeleteOrder}
              showToast={showToast}
            />
          )}

          {adminTab === 'inventory' && (
            <InventoryBatchesTab
              materials={materials}
              products={products}
              batches={batches}
              onAdjustMaterial={handleAdjustMaterial}
              onRestockMaterial={handleRestockMaterial}
              onRecordBatch={handleRecordBatch}
            />
          )}

          {adminTab === 'products' && (
            <ProductsTab
              products={products}
              orders={combinedOrders}
              financeSettings={financeSettings}
              onSaveFinanceSettings={handleSaveFinanceSettings}
              onSyncPricingTable={handleSyncPricingTable}
              onCreateProduct={handleCreateProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
            />
          )}
        </AdminLayout>
      </>
    );
  }

  // Case 2: Opened via ?admin=1 or ?edit=1 while NOT authenticated -> Full Login Gate
  if (showAdminPanel && !session.authenticated) {
    return (
      <div className="relative min-h-screen text-[#14532D]">
        {pageBackgroundLayer}
        <div className="relative z-10">
          {toastBanner}
          <StorefrontHeader
            activeNav={activeNav}
            onSelectNav={handleSelectNav}
            cartCount={cartCount}
            isAuthenticated={false}
            onOpenCart={() => {
              setAdminPanelRoute(false);
              setCartOpen(true);
            }}
            onRequestAdminAccess={() => setAdminPanelRoute(true)}
            onLogout={handleLogout}
            onSyncSupabase={handleSyncSupabaseNow}
            onExportHtml={handleExportStandaloneHtml}
            isExportingHtml={exportingHtml}
          />
          <AdminLoginView
            mode="page"
            onLogin={handleLogin}
            onCancel={() => setAdminPanelRoute(false)}
          />
        </div>
      </div>
    );
  }

  // Case 2.5: Dedicated /truy-xuat?code=...&lot=... Product Traceability Page
  if (isTracePageRoute) {
    return (
      <ProductTracePage
        products={products}
        batches={batches}
        onBackToStore={() => {
          if (typeof window !== 'undefined') {
            window.history.pushState({}, '', '/');
          }
          setIsTracePageRoute(false);
        }}
      />
    );
  }

  // Case 3: Public Customer Storefront & Brand Portal
  return (
    <div className="relative min-h-screen text-[#14532D]">
      {pageBackgroundLayer}
      <div className="relative z-10">
        {toastBanner}
        {adminRealtimeOverlays}

        <StorefrontHeader
          activeNav={activeNav}
          onSelectNav={handleSelectNav}
          activeQuickTab={
            mobileTab === 'products' || activeNav === 'products'
              ? 'products'
              : (mobileTab === 'explore' && mobileExploreSubTab === 'map') || activeNav === 'map'
                ? 'hat-map'
                : (mobileTab === 'explore' && mobileExploreSubTab === 'story') || activeNav === 'story'
                  ? 'hat-story'
                  : (mobileTab === 'explore' && mobileExploreSubTab === 'passport') ||
                      activeNav === 'passport' ||
                      activeNav === 'qr'
                    ? 'qr-passport'
                    : (mobileTab === 'journey' && mobileJourneySubTab === 'evidence') ||
                        activeNav === 'evidence'
                      ? 'evidence'
                      : (mobileTab === 'journey' && mobileJourneySubTab === 'members') ||
                          activeNav === 'makers'
                        ? 'makers'
                        : undefined
          }
          cartCount={cartCount}
          isAuthenticated={session.authenticated}
          onOpenCart={() => setCartOpen(true)}
          onOpenOrderLookup={() => setOrderLookupOpen(true)}
          onRequestAdminAccess={handleRequestAdminAccess}
          onLogout={handleLogout}
          onSyncSupabase={handleSyncSupabaseNow}
          onExportHtml={handleExportStandaloneHtml}
          isExportingHtml={exportingHtml}
          pendingOrdersCount={pendingOrderCount}
          onOpenOrdersModal={() => setOrdersModalOpen(true)}
          mobileSearchQuery={mobileSearchQuery}
          onMobileSearchChange={(q) => {
            setMobileSearchQuery(q);
            if (q.trim().length > 0 && mobileTab !== 'products') {
              setMobileTab('products');
            }
          }}
          onMobileGoAccount={() => {
            setMobileTab('account');
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
          onMobileGoHome={() => {
            setMobileTab('home');
            if (typeof window !== 'undefined') {
              window.scrollTo({ top: 0, behavior: 'auto' });
            }
          }}
        />

        <StorefrontView
          activeNav={activeNav}
          onSelectNav={handleSelectNav}
          products={products}
          batches={batches}
          seedMakers={seedMakers}
          isAuthenticated={session.authenticated}
          selectedBatchCode={selectedBatchCode}
          onSelectBatchCode={setSelectedBatchCode}
          onAddToCart={handleQuickOrder}
          onOpenProductDetail={setActiveProductDetail}
          onUpdateMakerPhoto={handleUpdateMakerPhoto}
          onRequestAdminAccess={handleRequestAdminAccess}
          realtimeOrders={realtimeModalOrders}
          onChangeOrderStatus={handleChangeRealtimeStatus}
          onSaveOrderTrackingCode={handleSaveTrackingCode}
          onRefreshOrders={() => refreshRealtimeOrders(false)}
          hotline={hotline}
          showToast={showToast}
          mobileTab={mobileTab}
          onChangeMobileTab={setMobileTab}
          mobileExploreSubTab={mobileExploreSubTab}
          onChangeMobileExploreSubTab={setMobileExploreSubTab}
          mobileJourneySubTab={mobileJourneySubTab}
          onChangeMobileJourneySubTab={setMobileJourneySubTab}
          mobileSearchQuery={mobileSearchQuery}
          cartCount={cartCount}
          pendingOrderCount={pendingOrderCount}
          onOpenOrdersModal={() => setOrdersModalOpen(true)}
          onOpenOrderLookup={() => setOrderLookupOpen(true)}
          onSyncSupabase={handleSyncSupabaseNow}
          onExportHtml={handleExportStandaloneHtml}
          isExportingHtml={exportingHtml}
          onLogout={handleLogout}
          financeOrders={combinedOrders}
          financeSettings={financeSettings}
          onSaveFinanceSettings={handleSaveFinanceSettings}
          onQuickSaveProduct={(productId, patch) => handleUpdateProduct(productId, patch)}
          onSyncPricingTable={handleSyncPricingTable}
          productReviews={productReviews}
        />

        <CustomerOrderNotifier
          orders={realtimeModalOrders}
          onOpenLookup={() => setOrderLookupOpen(true)}
        />

        <CustomerOrderLookupModal
          isOpen={orderLookupOpen}
          onClose={() => setOrderLookupOpen(false)}
          sharedOrders={realtimeModalOrders}
          showToast={showToast}
        />

        <CartDrawer
          open={cartOpen}
          items={syncedCart}
          allProducts={products}
          onClose={() => setCartOpen(false)}
          onAddExtraProduct={handleAddExtraProduct}
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onSubmitOrder={handleCustomerCheckout}
          onOpenOrderLookup={() => {
            setCartOpen(false);
            setOrderLookupOpen(true);
          }}
        />

        <ProductDetailModal
          product={activeProductDetail}
          onClose={() => {
            setActiveProductDetail(null);
            setReviewDeepLink({ openForm: false, lookup: '' });
          }}
          onAddToCart={handleQuickOrder}
          onInspectBatch={handleInspectBatchFromModal}
          reviews={productReviews}
          orders={[
            ...(realtimeModalOrders as unknown as Array<Record<string, unknown>>),
            ...(combinedOrders as unknown as Array<Record<string, unknown>>),
          ]}
          isAdmin={session.authenticated}
          onSubmitReview={handleSubmitProductReview}
          onDeleteReview={handleDeleteProductReview}
          initialOpenReviewForm={reviewDeepLink.openForm}
          initialReviewLookup={reviewDeepLink.lookup}
        />

        {loginModalOpen && (
          <AdminLoginView
            mode="modal"
            onLogin={handleLogin}
            onCancel={() => setLoginModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
