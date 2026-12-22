import { Order, Product, ProductionBatch, RawMaterial, SeedMaker } from '../types';
import { BOT_NGU_COC_IMAGE_DATA_URL } from './botNguCocImageBase64';
import { KEO_LAC_IMAGE_DATA_URL } from './keoLacImageBase64';

export const CONTACT_PHONE = '0817822301';
export const CONTACT_PHONE_DISPLAY = '0817 822 301';
export const SCHOOL_ORIGIN =
  'Trường THCS Tràng Xá - Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên';

export const INITIAL_SEED_MAKERS: SeedMaker[] = [
  {
    id: 'maker-1',
    badge: 'Nhóm dự án',
    title: 'Nhóm dự án Hạt Lành',
    subtitle: 'Thành viên chủ lực thực hiện',
    summary:
      'Nghiên cứu sản phẩm lạc đỏ – vừng vàng – đỗ quê, khảo sát, xây dựng nội dung, công nghệ truy xuất QR và vận hành dự án.',
    detailTasks: [
      'Khảo sát nhu cầu sử dụng muối vừng ngũ cốc 500g, kẹo lạc và bột ngũ cốc dinh dưỡng.',
      'Thiết kế bộ nhận diện Hạt Lành Tràng Xá – Gieo Giá Trị Vàng, câu chuyện hạt và tem truy xuất QR.',
      'Vận hành thử nghiệm gian hàng, theo dõi đơn hàng và đóng góp quỹ hỗ trợ học sinh.',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-2',
    badge: 'Giáo viên',
    title: 'Giáo viên hướng dẫn',
    subtitle: 'Người đồng hành chuyên môn',
    summary:
      'Hướng dẫn phương pháp nghiên cứu, tích hợp STEM & chuyển đổi số, phản biện và kết nối nguồn lực tại nhà trường.',
    detailTasks: [
      'Định hướng quy trình nghiên cứu khoa học – khởi nghiệp, chuẩn hóa số liệu và hồ sơ dự án.',
      'Hướng dẫn ứng dụng công nghệ web, mã QR truy xuất nguồn gốc và quản lý chi phí – giá vốn.',
      'Kết nối hoạt động trải nghiệm, rèn kỹ năng thuyết trình và phản biện cho học sinh.',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-3',
    badge: 'Chuyên gia',
    title: 'Chuyên gia cố vấn',
    subtitle: 'Chuyên môn & phản biện',
    summary:
      'Bổ sung góc nhìn chuyên môn về an toàn thực phẩm, thị trường, tính giá vốn và khả năng phát triển thực tế.',
    detailTasks: [
      'Góp ý quy trình rang, sấy, đóng gói và bảo quản đảm bảo vệ sinh an toàn thực phẩm.',
      'Tư vấn định giá bán, tối ưu định mức nguyên liệu và kế hoạch tiếp cận khách hàng.',
      'Phản biện điểm mạnh – điểm cần hoàn thiện để nâng cao tính khả thi và nhân rộng.',
    ],
    photoUrl: '',
  },
  {
    id: 'maker-4',
    badge: 'Vùng nguyên liệu',
    title: 'Người làm ra nguyên liệu',
    subtitle: 'Người gieo hạt Tràng Xá',
    summary:
      'Cung cấp tri thức bản địa, vùng nguyên liệu sạch và câu chuyện thực tế tại xã Tràng Xá, tỉnh Thái Nguyên.',
    detailTasks: [
      'Gieo trồng và chăm sóc lạc đỏ, vừng vàng, đỗ đen xanh lòng, đỗ quê theo hướng an toàn.',
      'Chia sẻ kinh nghiệm chọn hạt, phơi nắng, rang hạ thổ và giữ gìn hương vị truyền thống.',
      'Đồng hành minh bạch nguồn gốc nguyên liệu cho từng mẻ sản phẩm Hạt Lành Tràng Xá.',
    ],
    photoUrl: '',
  },
];

export const BRAND_IMAGES = {
  hero: '/src/assets/images/hero_trang_xa_harvest_1796195396220.jpg',
  muoiVung:
    '/assets/aistudio/1796442059115_1507933094795599069_1507933094795599069_84b6017d08380b2d202aded869c1be32_1db2acfd.jpg',
  keoLac: KEO_LAC_IMAGE_DATA_URL,
  botNguCoc: BOT_NGU_COC_IMAGE_DATA_URL,
  suaHat: '/src/assets/images/sua_hat_mac_ca_1797556742015.jpg',
  combo: '/src/assets/images/product_combo_qua_tang_1796195399905.jpg',
  roasting: '/src/assets/images/story_roasting_craft_1796195401490.jpg',
};

export const PRODUCT_IMAGE_OPTIONS = [
  { label: 'Muối vừng truyền thống Tràng Xá', url: BRAND_IMAGES.muoiVung },
  { label: 'Kẹo lạc truyền thống', url: BRAND_IMAGES.keoLac },
  { label: 'Bột ngũ cốc dinh dưỡng Tràng Xá', url: BRAND_IMAGES.botNguCoc },
  { label: 'Sữa hạt mắc ca & hạt quê Tràng Xá', url: BRAND_IMAGES.suaHat },
  { label: 'Combo quà quê Hạt Lành', url: BRAND_IMAGES.combo },
];

export const CATEGORY_LABELS: Record<string, string> = {
  all: 'Tất cả',
  'muoi-vung': 'Muối vừng',
  'keo-lac': 'Kẹo lạc',
  'bot-ngu-coc': 'Bột ngũ cốc',
  'sua-hat': 'Sữa hạt',
  combo: 'Combo quà',
};

export const FREE_SHIPPING_THRESHOLD = 150000;
export const DEFAULT_SHIPPING_FEE = 20000;

function daysAgoIso(days: number, hoursOffset = 2): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(Math.max(8, d.getHours() - hoursOffset), 15, 0, 0);
  return d.toISOString();
}

function daysAgoDate(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function addMonthsDate(dateStr: string, months: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function addDaysDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createSeedMaterials(): RawMaterial[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'nl-1',
      code: 'NL-LD01',
      name: 'Lạc nhân đỏ Tràng Xá',
      category: 'nong-san',
      unit: 'kg',
      quantity: 18.5,
      minThreshold: 5,
      unitCost: 58000,
      supplier: 'Tổ hợp tác nông dân bản Lân Khát, Tràng Xá',
      updatedAt: now,
    },
    {
      id: 'nl-2',
      code: 'NL-VV02',
      name: 'Vừng vàng đãi sạch',
      category: 'nong-san',
      unit: 'kg',
      quantity: 9.2,
      minThreshold: 3,
      unitCost: 75000,
      supplier: 'Hộ trồng vừng xóm Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
      updatedAt: now,
    },
    {
      id: 'nl-3',
      code: 'NL-VD03',
      name: 'Vừng đen quê',
      category: 'nong-san',
      unit: 'kg',
      quantity: 2.0,
      minThreshold: 2.5,
      unitCost: 85000,
      supplier: 'Hộ trồng vừng xã Tràng Xá, Thái Nguyên',
      updatedAt: now,
    },
    {
      id: 'nl-4',
      code: 'NL-DT04',
      name: 'Đậu đen xanh lòng & đậu quê',
      category: 'nong-san',
      unit: 'kg',
      quantity: 14.0,
      minThreshold: 4,
      unitCost: 48000,
      supplier: 'HTX Nông sản sạch Tràng Xá, tỉnh Thái Nguyên',
      updatedAt: now,
    },
    {
      id: 'nl-5',
      code: 'NL-HD05',
      name: 'Hạt dinh dưỡng (Điều, Óc chó, Hạnh nhân)',
      category: 'nong-san',
      unit: 'kg',
      quantity: 3.8,
      minThreshold: 2,
      unitCost: 240000,
      supplier: 'Nguồn hạt sạch tuyển chọn Việt Nam',
      updatedAt: now,
    },
    {
      id: 'nl-6',
      code: 'NL-MN06',
      name: 'Mạch nha nếp & Đường mía thô',
      category: 'phu-lieu',
      unit: 'kg',
      quantity: 8.0,
      minThreshold: 3,
      unitCost: 35000,
      supplier: 'Lò mạch nha thủ công Thái Nguyên',
      updatedAt: now,
    },
    {
      id: 'nl-7',
      code: 'BB-HU07',
      name: 'Hũ PET 500g nắp nhôm / Túi zip + Tem QR',
      category: 'bao-bi',
      unit: 'bộ',
      quantity: 42,
      minThreshold: 15,
      unitCost: 5500,
      supplier: 'Xưởng bao bì thực phẩm sạch & In tem QR',
      updatedAt: now,
    },
  ];
}

export function createSeedProducts(): Product[] {
  const d0 = daysAgoDate(0);
  const d1 = daysAgoDate(1);
  const d2 = daysAgoDate(2);

  return [
    {
      id: 'sp-1',
      sku: 'HL-MV500',
      name: 'Muối vừng truyền thống Tràng Xá',
      category: 'muoi-vung',
      packaging: 'Hũ 500g',
      ingredients:
        'Lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm thủ công, muối hạt tinh khiết rang giòn – giữ trọn vị bùi béo tự nhiên, không chất bảo quản.',
      description:
        'Rang thủ công từng mẻ nhỏ trên chảo gang lửa liu riu từ lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm cùng muối hạt tinh khiết rang giòn. Giữ trọn vị bùi béo tự nhiên, không chất bảo quản — hũ 500g tiện lợi cho cả gia đình ăn cùng cơm nóng, xôi sáng hay rau củ luộc.',
      usageGuide:
        'Dùng trực tiếp với cơm nóng, xôi, cháo hoặc trộn rau củ. Đậy kín nắp sau khi dùng, bảo quản nơi khô ráo thoáng mát.',
      price: 95000,
      costPrice: 48000,
      stock: 28,
      inStock: true,
      isActive: true,
      imageUrl: BRAND_IMAGES.muoiVung,
      latestBatchCode: 'TX-MV-021226',
      latestRoastDate: d0,
      farmerHousehold: 'Hộ trồng lạc & vừng sạch xóm Đông Bo – Tràng Xá',
      recipe: [
        { materialId: 'nl-1', amountPerUnit: 0.28 },
        { materialId: 'nl-2', amountPerUnit: 0.14 },
        { materialId: 'nl-3', amountPerUnit: 0.06 },
        { materialId: 'nl-7', amountPerUnit: 1 },
      ],
    },
    {
      id: 'sp-2',
      sku: 'HL-KL500',
      name: 'Kẹo Lạc Giòn Tan Truyền Thống',
      category: 'keo-lac',
      packaging: 'Hũ nhựa nắp đỏ 500g',
      ingredients:
        'Lạc nhân đỏ chọn lọc rang chín tới, vừng trắng thơm, mạch nha nếp cái, đường mía thô.',
      description:
        'Giòn rụm không dính răng, vị ngọt thanh nhẹ từ mạch nha nếp cái thay vì đường tinh luyện. Hũ 500g đầy ắp hạt lạc đỏ chắc mẩy kết hợp lớp vừng rang thơm chuẩn vị thưởng trà Thái Nguyên.',
      usageGuide:
        'Ngon nhất khi thưởng thức cùng trà xanh Thái Nguyên ấm nóng. Đậy kín nắp hũ sau mỗi lần mở để giữ trọn độ giòn.',
      price: 60000,
      costPrice: 33000,
      stock: 35,
      inStock: true,
      isActive: true,
      imageUrl: BRAND_IMAGES.keoLac,
      latestBatchCode: 'TX-KL-011226',
      latestRoastDate: d1,
      farmerHousehold: 'Vùng lạc đồi Tràng Xá & cơ sở nấu mạch nha thủ công',
      recipe: [
        { materialId: 'nl-1', amountPerUnit: 0.32 },
        { materialId: 'nl-2', amountPerUnit: 0.075 },
        { materialId: 'nl-6', amountPerUnit: 0.1 },
        { materialId: 'nl-7', amountPerUnit: 1 },
      ],
    },
    {
      id: 'sp-3',
      sku: 'HL-NC500',
      name: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
      category: 'bot-ngu-coc',
      packaging: 'Hũ 500g',
      ingredients:
        'Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn – rang chín thủ công và nghiền mịn nguyên chất, thơm bùi tự nhiên, không đường, không chất bảo quản.',
      description:
        'Tuyển chọn từ lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen cùng vừng vàng & vừng đen quê nhà, đãi sạch phơi nắng tự nhiên rồi rang chín thủ công riêng từng loại trước khi nghiền mịn nguyên chất. Thơm bùi tự nhiên, không đường, không chất bảo quản — giàu dinh dưỡng cho bữa sáng, mẹ bầu, học sinh và người lớn tuổi.',
      usageGuide:
        'Pha 3 thìa bột (30g) với 200ml nước ấm 70–80°C, khuấy đều. Có thể thêm sữa tươi hoặc mật ong tùy khẩu vị.',
      price: 135000,
      costPrice: 68000,
      stock: 19,
      inStock: true,
      isActive: true,
      imageUrl: BRAND_IMAGES.botNguCoc,
      latestBatchCode: 'TX-NC-301126',
      latestRoastDate: d2,
      farmerHousehold: 'Liên kết hộ canh tác đậu & ngũ cốc sạch Tràng Xá',
      recipe: [
        { materialId: 'nl-4', amountPerUnit: 0.24 },
        { materialId: 'nl-1', amountPerUnit: 0.14 },
        { materialId: 'nl-2', amountPerUnit: 0.06 },
        { materialId: 'nl-3', amountPerUnit: 0.06 },
        { materialId: 'nl-7', amountPerUnit: 1 },
      ],
    },
    {
      id: 'sp-4',
      sku: 'HL-CB1000',
      name: 'Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)',
      category: 'combo',
      packaging: 'Hộp quà 1000g (2 x 500g)',
      ingredients:
        '1 Hũ Muối vừng truyền thống Tràng Xá 500g + 1 Hũ Kẹo Lạc Truyền Thống 500g kèm túi giấy quà tặng và thiệp nguồn gốc.',
      description:
        'Món quà quê mộc mạc gói trọn hương vị đất trời xã Tràng Xá, tỉnh Thái Nguyên. Phù hợp biếu tặng ông bà, người thân và đối tác với tem mã QR truy xuất ngày rang trên từng sản phẩm.',
      usageGuide:
        'Mỗi sản phẩm trong combo có mã QR truy xuất mẻ rang riêng. Bảo quản nơi khô ráo, tránh nắng trực tiếp.',
      price: 170000,
      costPrice: 88000,
      stock: 14,
      inStock: true,
      isActive: true,
      imageUrl: BRAND_IMAGES.combo,
      latestBatchCode: 'TX-CB-021226',
      latestRoastDate: d0,
      farmerHousehold: 'Tuyển chọn từ các mẻ rang đặc trưng Tràng Xá',
      recipe: [
        { materialId: 'nl-1', amountPerUnit: 0.54 },
        { materialId: 'nl-2', amountPerUnit: 0.205 },
        { materialId: 'nl-5', amountPerUnit: 0.08 },
        { materialId: 'nl-6', amountPerUnit: 0.1 },
        { materialId: 'nl-7', amountPerUnit: 2 },
      ],
    },
    {
      id: 'sp-5',
      sku: 'HL-SH330',
      name: 'Sữa Hạt Mắc Ca & Hạt Quê Tràng Xá',
      category: 'sua-hat',
      packaging: 'Chai thủy tinh 330ml',
      ingredients:
        'Nhân hạt mắc ca sạch xóm Là Bo – Tràng Xá, lạc đỏ, hạt sen, đậu quê tuyển chọn, nước tinh khiết và đường phèn tự nhiên — không chất bảo quản.',
      description:
        'Xay nấu thủ công tươi mới mỗi ngày từ nhân mắc ca đồi Tràng Xá béo ngậy hòa quyện lạc đỏ, hạt sen và đậu quê. Vị sánh mịn, thơm bùi tự nhiên, ít ngọt thanh mát, giàu Omega và dưỡng chất cho bữa sáng năng lượng.',
      usageGuide:
        'Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: bảo quản chỉ 2 - 3 ngày trong ngăn mát tủ lạnh (2–5°C).',
      price: 45000,
      costPrice: 22000,
      stock: 24,
      inStock: true,
      isActive: true,
      imageUrl: BRAND_IMAGES.suaHat,
      latestBatchCode: 'TX-SH-051226',
      latestRoastDate: d0,
      farmerHousehold: 'Vườn mắc ca xóm Là Bo & hộ trồng hạt sạch xã Tràng Xá',
      recipe: [
        { materialId: 'nl-1', amountPerUnit: 0.08 },
        { materialId: 'nl-4', amountPerUnit: 0.06 },
        { materialId: 'nl-7', amountPerUnit: 1 },
      ],
    },
  ];
}

export function createSeedBatches(): ProductionBatch[] {
  const d0 = daysAgoDate(0);
  const d1 = daysAgoDate(1);
  const d2 = daysAgoDate(2);
  const d4 = daysAgoDate(4);

  return [
    {
      id: 'batch-1',
      batchCode: 'TX-MV-021226',
      productId: 'sp-1',
      productName: 'Muối vừng truyền thống Tràng Xá',
      packaging: 'Hũ 500g',
      quantityProduced: 25,
      roastedDate: d0,
      expiryDate: addMonthsDate(d0, 4),
      originNote: `${SCHOOL_ORIGIN} · Lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm thủ công, muối hạt tinh khiết rang giòn.`,
      roasterName: 'Bếp rang thủ công Hạt Lành — Xã Tràng Xá',
      materialsUsed: [
        { materialId: 'nl-1', materialName: 'Lạc nhân đỏ Tràng Xá', unit: 'kg', quantityUsed: 7.0, unitCost: 58000, lineCost: 406000 },
        { materialId: 'nl-2', materialName: 'Vừng vàng đãi sạch', unit: 'kg', quantityUsed: 3.5, unitCost: 75000, lineCost: 262500 },
        { materialId: 'nl-3', materialName: 'Vừng đen quê', unit: 'kg', quantityUsed: 1.5, unitCost: 85000, lineCost: 127500 },
        { materialId: 'nl-7', materialName: 'Hũ PET 500g nắp nhôm / Túi zip + Tem QR', unit: 'bộ', quantityUsed: 25, unitCost: 5500, lineCost: 137500 },
      ],
      totalMaterialCost: 933500,
      unitCost: 37340,
      createdAt: daysAgoIso(0, 4),
    },
    {
      id: 'batch-2',
      batchCode: 'TX-KL-011226',
      productId: 'sp-2',
      productName: 'Kẹo Lạc Giòn Tan Truyền Thống',
      packaging: 'Hũ nhựa nắp đỏ 500g',
      quantityProduced: 30,
      roastedDate: d1,
      expiryDate: addMonthsDate(d1, 3),
      originNote: `${SCHOOL_ORIGIN} · Vùng lạc đồi Tràng Xá & cơ sở nấu mạch nha thủ công.`,
      roasterName: 'Bếp kẹo thủ công Hạt Lành — Xã Tràng Xá',
      materialsUsed: [
        { materialId: 'nl-1', materialName: 'Lạc nhân đỏ Tràng Xá', unit: 'kg', quantityUsed: 9.6, unitCost: 58000, lineCost: 556800 },
        { materialId: 'nl-2', materialName: 'Vừng vàng đãi sạch', unit: 'kg', quantityUsed: 2.25, unitCost: 75000, lineCost: 168750 },
        { materialId: 'nl-6', materialName: 'Mạch nha nếp & Đường mía thô', unit: 'kg', quantityUsed: 3.0, unitCost: 35000, lineCost: 105000 },
        { materialId: 'nl-7', materialName: 'Hũ PET 500g nắp nhôm / Túi zip + Tem QR', unit: 'bộ', quantityUsed: 30, unitCost: 5500, lineCost: 165000 },
      ],
      totalMaterialCost: 995550,
      unitCost: 33185,
      createdAt: daysAgoIso(1, 3),
    },
    {
      id: 'batch-3',
      batchCode: 'TX-NC-301126',
      productId: 'sp-3',
      productName: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
      packaging: 'Hũ 500g',
      quantityProduced: 18,
      roastedDate: d2,
      expiryDate: addMonthsDate(d2, 6),
      originNote: `${SCHOOL_ORIGIN} · Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn rang chín thủ công.`,
      roasterName: 'Bếp rang thủ công Hạt Lành — Xã Tràng Xá',
      materialsUsed: [
        { materialId: 'nl-4', materialName: 'Đậu đen xanh lòng & đậu xanh quê', unit: 'kg', quantityUsed: 4.3, unitCost: 48000, lineCost: 206400 },
        { materialId: 'nl-1', materialName: 'Lạc nhân đỏ Tràng Xá & hạt sen', unit: 'kg', quantityUsed: 2.5, unitCost: 58000, lineCost: 145000 },
        { materialId: 'nl-2', materialName: 'Vừng vàng đãi sạch', unit: 'kg', quantityUsed: 1.1, unitCost: 75000, lineCost: 82500 },
        { materialId: 'nl-3', materialName: 'Vừng đen quê', unit: 'kg', quantityUsed: 1.1, unitCost: 85000, lineCost: 93500 },
        { materialId: 'nl-7', materialName: 'Hũ PET 500g nắp đỏ + Tem QR', unit: 'bộ', quantityUsed: 18, unitCost: 5500, lineCost: 99000 },
      ],
      totalMaterialCost: 626400,
      unitCost: 34800,
      createdAt: daysAgoIso(2, 5),
    },
    {
      id: 'batch-4',
      batchCode: 'TX-CB-021226',
      productId: 'sp-4',
      productName: 'Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)',
      packaging: 'Hộp quà 1000g (2 x 500g)',
      quantityProduced: 12,
      roastedDate: d4,
      expiryDate: addMonthsDate(d4, 3),
      originNote:
        `${SCHOOL_ORIGIN} · Tuyển chọn từ các mẻ rang đặc trưng TX-MV-021226 và TX-KL-011226.`,
      roasterName: 'Xưởng đóng gói Hạt Lành Tràng Xá',
      materialsUsed: [
        { materialId: 'nl-1', materialName: 'Lạc nhân đỏ Tràng Xá', unit: 'kg', quantityUsed: 6.48, unitCost: 58000, lineCost: 375840 },
        { materialId: 'nl-2', materialName: 'Vừng vàng đãi sạch', unit: 'kg', quantityUsed: 2.46, unitCost: 75000, lineCost: 184500 },
        { materialId: 'nl-6', materialName: 'Mạch nha nếp & Đường mía thô', unit: 'kg', quantityUsed: 1.2, unitCost: 35000, lineCost: 42000 },
        { materialId: 'nl-7', materialName: 'Hũ PET 500g nắp nhôm / Túi zip + Tem QR', unit: 'bộ', quantityUsed: 24, unitCost: 5500, lineCost: 132000 },
      ],
      totalMaterialCost: 734340,
      unitCost: 61195,
      createdAt: daysAgoIso(4, 2),
    },
    {
      id: 'batch-5',
      batchCode: 'TX-SH-051226',
      productId: 'sp-5',
      productName: 'Sữa Hạt Mắc Ca & Hạt Quê Tràng Xá',
      packaging: 'Chai thủy tinh 330ml',
      quantityProduced: 24,
      roastedDate: d0,
      expiryDate: addDaysDate(d0, 3),
      originNote:
        `${SCHOOL_ORIGIN} · Nhân mắc ca sạch xóm Là Bo kết hợp lạc đỏ, hạt sen và đậu quê nấu thủ công trong ngày.`,
      roasterName: 'Bếp sữa hạt thủ công Hạt Lành — Xã Tràng Xá',
      materialsUsed: [
        { materialId: 'nl-1', materialName: 'Lạc nhân đỏ & nhân mắc ca xóm Là Bo', unit: 'kg', quantityUsed: 2.0, unitCost: 95000, lineCost: 190000 },
        { materialId: 'nl-4', materialName: 'Đậu quê & hạt sen tuyển chọn', unit: 'kg', quantityUsed: 1.5, unitCost: 48000, lineCost: 72000 },
        { materialId: 'nl-7', materialName: 'Chai thủy tinh 330ml + nắp kraft + Tem QR', unit: 'bộ', quantityUsed: 24, unitCost: 6500, lineCost: 156000 },
      ],
      totalMaterialCost: 418000,
      unitCost: 17417,
      createdAt: daysAgoIso(0, 2),
    },
  ];
}

export function createSeedOrders(): Order[] {
  return [
    {
      id: 'ord-1',
      orderCode: 'DH-2603',
      customerName: 'Anh Trần Minh Đức',
      customerPhone: '0976 334 902',
      customerAddress: 'Thị trấn Chùa Hang, Đồng Hỷ, Thái Nguyên',
      note: 'Ghi thiệp chúc mừng giúp shop nhé.',
      source: 'web',
      status: 'new',
      items: [
        {
          productId: 'sp-4',
          productName: 'Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)',
          packaging: 'Hộp quà 1000g',
          quantity: 2,
          unitPrice: 170000,
          unitCost: 88000,
        },
      ],
      subtotal: 340000,
      totalCost: 176000,
      shippingFee: 0,
      totalAmount: 340000,
      createdAt: daysAgoIso(0, 1),
      updatedAt: daysAgoIso(0, 1),
    },
    {
      id: 'ord-2',
      orderCode: 'DH-2602',
      customerName: 'Cô Vũ Thị Hạnh',
      customerPhone: '0912 778 410',
      customerAddress: 'Xóm Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên',
      note: 'Lấy mẻ rang mới sáng nay.',
      source: 'direct',
      status: 'making',
      items: [
        {
          productId: 'sp-3',
          productName: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
          packaging: 'Hũ 500g',
          quantity: 2,
          unitPrice: 135000,
          unitCost: 68000,
        },
      ],
      subtotal: 270000,
      totalCost: 136000,
      shippingFee: 0,
      totalAmount: 270000,
      createdAt: daysAgoIso(0, 3),
      updatedAt: daysAgoIso(0, 2),
    },
    {
      id: 'ord-3',
      orderCode: 'DH-2601',
      customerName: 'Chị Nguyễn Lan Hương',
      customerPhone: '0984 512 389',
      customerAddress: '48 Lương Ngọc Quyến, TP. Thái Nguyên',
      note: 'Giao giờ hành chính.',
      source: 'zalo',
      status: 'completed',
      items: [
        {
          productId: 'sp-1',
          productName: 'Muối vừng truyền thống Tràng Xá',
          packaging: 'Hũ 500g',
          quantity: 2,
          unitPrice: 95000,
          unitCost: 48000,
        },
      ],
      subtotal: 190000,
      totalCost: 96000,
      shippingFee: 0,
      totalAmount: 190000,
      createdAt: daysAgoIso(0, 5),
      updatedAt: daysAgoIso(0, 2),
    },
    {
      id: 'ord-4',
      orderCode: 'DH-2598',
      customerName: 'Chị Lê Thu Thảo',
      customerPhone: '0963 729 055',
      customerAddress: '112 Trần Phú, TP. Bắc Giang',
      note: 'Đặt qua Fanpage Facebook, lấy kẹo lạc ít ngọt.',
      source: 'facebook',
      status: 'shipping',
      items: [
        {
          productId: 'sp-2',
          productName: 'Kẹo Lạc Giòn Tan Truyền Thống',
          packaging: 'Hũ nhựa nắp đỏ 500g',
          quantity: 3,
          unitPrice: 60000,
          unitCost: 33000,
        },
        {
          productId: 'sp-1',
          productName: 'Muối vừng truyền thống Tràng Xá',
          packaging: 'Hũ 500g',
          quantity: 2,
          unitPrice: 95000,
          unitCost: 48000,
        },
      ],
      subtotal: 370000,
      totalCost: 195000,
      shippingFee: 0,
      totalAmount: 370000,
      createdAt: daysAgoIso(1, 2),
      updatedAt: daysAgoIso(0, 4),
    },
    {
      id: 'ord-5',
      orderCode: 'DH-2595',
      customerName: 'Chị Phạm Thị Ngọc Ánh',
      customerPhone: '0904 651 932',
      customerAddress: 'Ngõ 68 Cầu Giấy, Quận Cầu Giấy, Hà Nội',
      note: 'Khách quen đặt lại lần 3 cho cả nhà.',
      source: 'web',
      status: 'completed',
      items: [
        {
          productId: 'sp-3',
          productName: 'Bột ngũ cốc dinh dưỡng Tràng Xá',
          packaging: 'Hũ 500g',
          quantity: 3,
          unitPrice: 135000,
          unitCost: 68000,
        },
        {
          productId: 'sp-1',
          productName: 'Muối vừng truyền thống Tràng Xá',
          packaging: 'Hũ 500g',
          quantity: 2,
          unitPrice: 95000,
          unitCost: 48000,
        },
      ],
      subtotal: 595000,
      totalCost: 300000,
      shippingFee: 0,
      totalAmount: 595000,
      createdAt: daysAgoIso(2, 3),
      updatedAt: daysAgoIso(1, 1),
    },
    {
      id: 'ord-6',
      orderCode: 'DH-2590',
      customerName: 'Anh Hoàng Văn Dũng',
      customerPhone: '0945 102 688',
      customerAddress: 'Trung tâm xã Tràng Xá, tỉnh Thái Nguyên',
      note: 'Đặt quà biếu cơ quan qua Zalo.',
      source: 'zalo',
      status: 'completed',
      items: [
        {
          productId: 'sp-4',
          productName: 'Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)',
          packaging: 'Hộp quà 1000g',
          quantity: 4,
          unitPrice: 170000,
          unitCost: 88000,
        },
      ],
      subtotal: 680000,
      totalCost: 352000,
      shippingFee: 0,
      totalAmount: 680000,
      createdAt: daysAgoIso(4, 2),
      updatedAt: daysAgoIso(3, 1),
    },
  ];
}
