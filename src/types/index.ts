export type ProductCategory = 'muoi-vung' | 'keo-lac' | 'bot-ngu-coc' | 'sua-hat' | 'combo';

export interface RecipeItem {
  materialId: string;
  amountPerUnit: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  packaging: string;
  ingredients: string;
  description: string;
  usageGuide: string;
  price: number; // Giá bán (VND)
  costPrice: number; // Giá vốn ước tính (VND)
  stock: number; // Tồn kho thành phẩm
  inStock: boolean;
  isActive: boolean; // Hiển thị trên gian hàng khách hay đang ẩn
  imageUrl: string;
  latestBatchCode: string;
  latestRoastDate: string; // YYYY-MM-DD
  farmerHousehold: string;
  priceSetByAdmin?: boolean; // Bảo lưu vĩnh viễn tên & giá bán do Admin đặt
  rating?: number; // Điểm đánh giá sao (1.0 - 5.0, mặc định 5.0)
  soldCount?: number; // Số lượng sản phẩm đã bán thực tế
  sold_count?: number; // Alias đồng bộ từ Supabase
  recipe: RecipeItem[];
}

export interface SeedStory {
  id: string;
  seedName: string;
  tag: string;
  title: string;
  legendOrigin: string;
  meaning: string;
  linkedCategory: ProductCategory;
  linkedCategoryLabel: string;
}

export interface SeedMaker {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  summary: string;
  detailTasks: string[];
  photoUrl: string;
}

export interface SeedSowerMember {
  id: string;
  group: string;
  role: string;
  badge?: string;
  name: string;
  classOrUnit: string;
  quote?: string;
  tasks: string;
  photoUrl: string;
}

export interface ProjectEvidence {
  id: string;
  title: string;
  category: string;
  date: string;
  caption: string;
  imageUrl: string;
}

export type StorefrontNav =
  | 'home'
  | 'products'
  | 'makers'
  | 'evidence'
  | 'passport'
  | 'qr'
  | 'map'
  | 'story'
  | 'pitch'
  | 'brandhub';

export interface RawMaterial {
  id: string;
  code: string;
  name: string;
  category: 'nong-san' | 'phu-lieu' | 'bao-bi';
  unit: string;
  quantity: number;
  minThreshold: number;
  unitCost: number;
  supplier: string;
  updatedAt: string;
}

export interface BatchMaterialUsage {
  materialId: string;
  materialName: string;
  unit: string;
  quantityUsed: number;
  unitCost: number;
  lineCost: number;
}

export interface ProductionBatch {
  id: string;
  batchCode: string;
  productId: string;
  productName: string;
  packaging: string;
  quantityProduced: number;
  roastedDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  originNote: string;
  roasterName: string;
  materialsUsed: BatchMaterialUsage[];
  totalMaterialCost: number;
  unitCost: number;
  createdAt: string;
}

export type OrderStatus = 'new' | 'making' | 'shipping' | 'completed' | 'cancelled';

export type OrderSource = 'web' | 'zalo' | 'facebook' | 'direct';

export interface OrderItem {
  productId: string;
  productName: string;
  packaging: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
}

export interface Order {
  id: string;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  note: string;
  source: OrderSource;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  totalCost: number;
  shippingFee: number;
  totalAmount: number;
  trackingCode?: string;
  shippingCarrier?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type AdminTab = 'overview' | 'orders' | 'inventory' | 'products';
