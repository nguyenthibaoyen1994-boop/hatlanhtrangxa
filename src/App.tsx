/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { getProductSoldCount, normalizeProductRating } from './utils/productMetrics';
import { exportStandaloneHtml } from './utils/standaloneHtmlExporter';
import { toValidOrderUuid } from './utils/viettelPost';

const PAGE_BACKGROUND_IMAGE = '/assets/aistudio/Gemini_Generated_Image__22__b0fe5563.png';

function readInitialModeFromUrl(): { wantsAdmin: boolean; batchCode: string } {
  if (typeof window === 'undefined') return { wantsAdmin: false, batchCode: '' };
  const params = new URLSearchParams(window.location.search);
  return {
    wantsAdmin: params.get('admin') === '1' || params.get('edit') === '1',
    batchCode: params.get('batch') || '',
  };
}

export default function App() {
  const initialUrl = useMemo(() => readInitialModeFromUrl(), []);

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
      }));

      if (!mounted) return;
      let latestProducts = data.products;
      if (Array.isArray(synced.products) && synced.products.length > 0) {
        productService.syncFromCloud(synced.products);
        latestProducts = synced.products;
        setProducts(synced.products);
      }
      if (Array.isArray(synced.batches) && synced.batches.length > 0) {
        batchService.syncFromCloud(synced.batches);
        setBatches(synced.batches);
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

      // Đồng bộ vốn đầu tư ban đầu (public.project_finance) và bảng giá/tồn (public.product_pricing)
      const [finRes, pricingRes] = await Promise.all([
        fetchProjectFinance(),
        fetchProductPricing(),
      ]);
      if (!mounted) return;
      setFinanceSettings(finRes.settings);
      if (pricingRes.rows.length > 0) {
        const mergedWithPricing = mergePricingIntoProducts(latestProducts, pricingRes.rows);
        productService.syncFromCloud(mergedWithPricing);
        setProducts(mergedWithPricing);
      } else if (pricingRes.fromCloud && latestProducts.length > 0) {
        // Bảng product_pricing đã sẵn sàng nhưng còn trống -> tự động đồng bộ danh mục hiện tại lên
        void upsertProductPricingRows(latestProducts);
      }
    });

    // Lắng nghe Realtime trên bảng `site_content` (id = 'main_config')
    const unsubscribeRealtime = subscribeSiteContentRealtime((remote) => {
      if (!mounted) return;
      if (Array.isArray(remote.products) && remote.products.length > 0) {
        productService.syncFromCloud(remote.products);
        setProducts(remote.products);
      }
      if (Array.isArray(remote.batches) && remote.batches.length > 0) {
        batchService.syncFromCloud(remote.batches);
        setBatches(remote.batches);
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
          productService.syncFromCloud(merged);
          return merged;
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

  // Đặt hàng nhanh 1 chạm: chọn sẵn sản phẩm (SL mặc định 1) và mở ngay bảng đặt đơn giữa màn hình
  const handleQuickOrder = useCallback((product: Product, quantity = 1) => {
    setCart([{ product, quantity: Math.max(1, quantity) }]);
    setCartOpen(true);
  }, []);

  // Thêm món mua kèm ngay trong bảng đặt đơn nhanh ("+ Thêm sản phẩm khác")
  const handleAddExtraProduct = useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  }, []);

  const handleUpdateCartQty = useCallback((productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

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
      const result = await orderService.create({
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        customerAddress: formData.customerAddress,
        note: formData.note,
        source: 'web',
        items,
      });

      // Đồng bộ tức thì đơn hàng lên Supabase (public.orders) + đám mây với cùng UUID
      const realtimeCreated = await submitRealtimeOrder({
        id: result.order.id,
        orderCode: result.order.orderCode,
        customerName: formData.customerName,
        customerPhone: formData.customerPhone,
        customerAddress: formData.customerAddress,
        customerNote: formData.note,
        cartItems: cart.map((c) => ({ product: c.product, qty: c.quantity })),
        totalAmount: result.order.totalAmount,
      });

      const mergedOrder: Order = {
        ...result.order,
        id: realtimeCreated.id,
        orderCode: realtimeCreated.order_code,
      };
      setOrders(result.orders);
      setProducts(result.products);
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
    },
    [cart, submitRealtimeOrder, showToast]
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

  // Tự động cộng dồn số lượng đã bán thực tế khi Admin xác nhận đơn chuyển sang "Đã hoàn thành"
  const bumpProductSoldCountOnDelivered = useCallback(
    async (
      orderId: string,
      prevStatusRaw: string | undefined,
      nextRtStatus: RealtimeOrderStatus
    ) => {
      if (nextRtStatus !== 'Đã hoàn thành') return;
      const prevNorm = String(prevStatusRaw || '').trim().toLowerCase();
      const wasAlreadyDelivered =
        prevNorm === 'delivered' ||
        prevNorm === 'completed' ||
        prevNorm === 'đã hoàn thành' ||
        prevNorm === 'đã giao / đã nhận' ||
        prevNorm === 'hoàn thành';
      if (wasAlreadyDelivered) return;

      const rtOrder = realtimeOrders.find((o) => o.id === orderId);
      const localOrder = orders.find((o) => o.id === orderId);
      const qtyByProductId = new Map<string, number>();
      const qtyByNameKey = new Map<string, number>();

      const normalizeNameKey = (v: string) =>
        String(v || '')
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/[^a-z0-9]/g, '');

      if (rtOrder && Array.isArray(rtOrder.items) && rtOrder.items.length > 0) {
        rtOrder.items.forEach((it) => {
          const qty = Math.max(1, Math.round(Number(it.qty) || 1));
          if (it.id) qtyByProductId.set(String(it.id), (qtyByProductId.get(String(it.id)) || 0) + qty);
          if (it.name) {
            const key = normalizeNameKey(it.name);
            if (key) qtyByNameKey.set(key, (qtyByNameKey.get(key) || 0) + qty);
          }
        });
      } else if (localOrder && Array.isArray(localOrder.items) && localOrder.items.length > 0) {
        localOrder.items.forEach((it) => {
          const qty = Math.max(1, Math.round(Number(it.quantity) || 1));
          if (it.productId) {
            qtyByProductId.set(String(it.productId), (qtyByProductId.get(String(it.productId)) || 0) + qty);
          }
          if (it.productName) {
            const key = normalizeNameKey(it.productName);
            if (key) qtyByNameKey.set(key, (qtyByNameKey.get(key) || 0) + qty);
          }
        });
      } else if (rtOrder?.items_summary) {
        String(rtOrder.items_summary)
          .split(/,\s*(?![^()]*\))|\n|;/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((seg) => {
            const m = seg.match(/^(.+?)\s*[x×*]\s*(\d+)\s*$/i);
            const name = (m ? m[1] : seg).trim();
            const qty = m ? Math.max(1, parseInt(m[2], 10) || 1) : 1;
            const key = normalizeNameKey(name);
            if (key) qtyByNameKey.set(key, (qtyByNameKey.get(key) || 0) + qty);
          });
      }

      if (qtyByProductId.size === 0 && qtyByNameKey.size === 0) return;

      let changed = false;
      const nextProducts = products.map((p) => {
        let delta = qtyByProductId.get(String(p.id)) || 0;
        if (delta === 0) {
          const pKey = normalizeNameKey(p.name);
          if (pKey && qtyByNameKey.has(pKey)) {
            delta = qtyByNameKey.get(pKey) || 0;
          }
        }
        if (delta <= 0) return p;
        changed = true;
        const nextSold = getProductSoldCount(p) + delta;
        return {
          ...p,
          soldCount: nextSold,
          sold_count: nextSold,
        };
      });

      if (!changed) return;
      productService.syncFromCloud(nextProducts);
      setProducts(nextProducts);
      await upsertSiteContentPatch({ products: nextProducts });
    },
    [realtimeOrders, orders, products]
  );

  // Admin Handlers
  const handleUpdateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (!canManageOrders) return;
      const fallback = findFallbackOrder(orderId);
      const rtStatus = appStatusToRealtimeStatus(status);
      await changeRealtimeOrderStatus(orderId, rtStatus, fallback);
      const nextOrders = await orderService.updateStatus(orderId, status);
      setOrders(nextOrders);
      await bumpProductSoldCountOnDelivered(orderId, fallback?.status, rtStatus);
      const codeLabel = fallback?.order_code ? ` #${fallback.order_code}` : '';
      showToast(
        `✅ Đã chuyển đơn${codeLabel} sang "${rtStatus}" (Khách hàng đã thấy cập nhật)`
      );
    },
    [
      canManageOrders,
      findFallbackOrder,
      changeRealtimeOrderStatus,
      bumpProductSoldCountOnDelivered,
      showToast,
    ]
  );

  const handleChangeRealtimeStatus = useCallback(
    async (orderId: string, status: RealtimeOrderStatus) => {
      if (!canManageOrders) return;
      const fallback = findFallbackOrder(orderId);
      await changeRealtimeOrderStatus(orderId, status, fallback);
      const nextOrders = await orderService.updateStatus(
        orderId,
        realtimeStatusToAppStatus(status)
      );
      setOrders(nextOrders);
      await bumpProductSoldCountOnDelivered(orderId, fallback?.status, status);
      const codeLabel = fallback?.order_code ? ` #${fallback.order_code}` : '';
      showToast(
        `✅ Đã chuyển đơn${codeLabel} sang "${status}" (Đã gửi thông báo cho khách)`
      );
    },
    [
      canManageOrders,
      findFallbackOrder,
      changeRealtimeOrderStatus,
      bumpProductSoldCountOnDelivered,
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
      const result = await orderService.create(input);
      const realtimeCreated = await submitRealtimeOrder({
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
      });
      setOrders(result.orders);
      setProducts(result.products);
      showToast(`Đã tạo đơn hàng #${realtimeCreated.order_code}.`);
    },
    [session.authenticated, submitRealtimeOrder, showToast]
  );

  const handleDeleteOrder = useCallback(
    async (orderId: string) => {
      if (!session.authenticated) return;
      await removeRealtimeOrder(orderId);
      const nextOrders = await orderService.remove(orderId);
      setOrders(nextOrders);
      showToast('Đã xóa đơn hàng.');
    },
    [session.authenticated, removeRealtimeOrder, showToast]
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
      productService.syncFromCloud(synced.products);
      setProducts(synced.products);
    }
    if (Array.isArray(synced.batches) && synced.batches.length > 0) {
      batchService.syncFromCloud(synced.batches);
      setBatches(synced.batches);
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
    /* Lớp ảnh nền ẩn toàn trang - Đặt ngay đầu thẻ bao ngoài cùng trong App.tsx */
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      <div
        className="w-full h-full bg-cover bg-center bg-no-repeat opacity-50 scale-105 transition-opacity duration-500"
        style={{
          backgroundImage: `url('${PAGE_BACKGROUND_IMAGE}')`,
        }}
      />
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
          onSyncSupabase={handleSyncSupabaseNow}
          onExportHtml={handleExportStandaloneHtml}
          isExportingHtml={exportingHtml}
          onLogout={handleLogout}
          financeOrders={combinedOrders}
          financeSettings={financeSettings}
          onSaveFinanceSettings={handleSaveFinanceSettings}
          onQuickSaveProduct={(productId, patch) => handleUpdateProduct(productId, patch)}
          onSyncPricingTable={handleSyncPricingTable}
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
          onClose={() => setActiveProductDetail(null)}
          onAddToCart={handleQuickOrder}
          onInspectBatch={handleInspectBatchFromModal}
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
