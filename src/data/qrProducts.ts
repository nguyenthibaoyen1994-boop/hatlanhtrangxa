export interface ProductTraceInfo {
  id: string;
  code: string; // Mã sản phẩm, vd: HLTX-MV01
  name: string; // Tên sản phẩm
  batchCode: string; // Lô sản xuất, vd: LO-202612-DB01
  mfgDate: string; // Ngày sản xuất, vd: 15/12/2026
  expiryDate: string; // Hạn sử dụng, vd: 15/06/2027 (6 tháng)
  price: number; // Giá bán (VNĐ)
  weight?: string; // Khối lượng, vd: 500g
  origin: string; // Nguồn gốc nguyên liệu
  productionAddress: string; // Địa chỉ sản xuất
  ingredients: string; // Thành phần đầy đủ
  usage: string; // Cách dùng
  storage?: string; // Bảo quản
  hotline: string; // Hotline hỗ trợ
  image?: string; // Ảnh sản phẩm thực tế
}

export const DEFAULT_PRODUCTION_ADDRESS =
  "Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên";

export const SAMPLE_TRACE_PRODUCTS: ProductTraceInfo[] = [
  {
    id: "sp-1",
    code: "HL-MV500",
    name: "Muối vừng truyền thống Tràng Xá",
    batchCode: "TX-MV-021226",
    mfgDate: "08/12/2026",
    expiryDate: "08/04/2027",
    price: 95000,
    weight: "Hũ 500g",
    origin: "Hộ trồng lạc & vừng sạch xóm Đông Bo – Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Lạc đỏ Tràng Xá tuyển chọn, vừng vàng & vừng đen rang thơm thủ công, muối hạt tinh khiết rang giòn – giữ trọn vị bùi béo tự nhiên, không chất bảo quản.",
    usage:
      "Dùng trực tiếp với cơm nóng, xôi, cháo hoặc trộn rau củ. Đậy kín nắp sau khi dùng, bảo quản nơi khô ráo thoáng mát.",
    storage: "Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
    hotline: "0817822301",
  },
  {
    id: "sp-2",
    code: "HL-KL500",
    name: "Kẹo Lạc Giòn Tan Truyền Thống",
    batchCode: "TX-KL-011226",
    mfgDate: "07/12/2026",
    expiryDate: "07/03/2027",
    price: 60000,
    weight: "Hũ nhựa nắp đỏ 500g",
    origin: "Vùng lạc đồi Tràng Xá & cơ sở nấu mạch nha thủ công tại xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Lạc nhân đỏ chọn lọc rang chín tới, vừng trắng thơm, mạch nha nếp cái, đường mía thô.",
    usage:
      "Ngon nhất khi thưởng thức cùng trà xanh Thái Nguyên ấm nóng. Đậy kín nắp hũ sau mỗi lần mở để giữ trọn độ giòn.",
    storage: "Bảo quản nơi khô ráo, thoáng mát, tránh nơi ẩm ướt hoặc nắng chiếu trực tiếp để giữ độ giòn.",
    hotline: "0817822301",
  },
  {
    id: "sp-3",
    code: "HL-NC500",
    name: "Bột ngũ cốc dinh dưỡng Tràng Xá",
    batchCode: "TX-NC-301126",
    mfgDate: "06/12/2026",
    expiryDate: "06/06/2027",
    price: 135000,
    weight: "Hũ 500g",
    origin: "Liên kết hộ canh tác đậu & ngũ cốc sạch Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Lạc đỏ Tràng Xá, hạt sen, đậu xanh, đậu đen, vừng vàng & vừng đen tuyển chọn – rang chín thủ công và nghiền mịn nguyên chất, thơm bùi tự nhiên, không đường, không chất bảo quản.",
    usage:
      "Pha 3 thìa bột (30g) với 200ml nước ấm 70–80°C, khuấy đều. Có thể thêm sữa tươi hoặc mật ong tùy khẩu vị.",
    storage: "Đậy kín nắp sau khi dùng, để nơi khô thoáng; nên sử dụng trong vòng 30 ngày sau khi mở.",
    hotline: "0817822301",
  },
  {
    id: "sp-4",
    code: "HL-CB1000",
    name: "Combo Quà Quê Hạt Lành (Muối vừng 500g + Kẹo lạc 500g)",
    batchCode: "TX-CB-021226",
    mfgDate: "04/12/2026",
    expiryDate: "04/03/2027",
    price: 170000,
    weight: "Hộp quà 1000g (2 x 500g)",
    origin: "Tuyển chọn từ các mẻ rang đặc trưng xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "1 Hũ Muối vừng truyền thống Tràng Xá 500g + 1 Hũ Kẹo Lạc Truyền Thống 500g kèm túi giấy quà tặng và thiệp nguồn gốc.",
    usage:
      "Mỗi sản phẩm trong combo có mã QR truy xuất mẻ rang riêng. Bảo quản nơi khô ráo, tránh nắng trực tiếp.",
    storage: "Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
    hotline: "0817822301",
  },
  {
    id: "sp-5",
    code: "HL-SH330",
    name: "Sữa Hạt Mắc Ca & Hạt Quê Tràng Xá",
    batchCode: "TX-SH-051226",
    mfgDate: "08/12/2026",
    expiryDate: "2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh)",
    price: 45000,
    weight: "Chai thủy tinh 330ml",
    origin: "Vườn mắc ca xóm Là Bo & hộ trồng hạt sạch xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Nhân hạt mắc ca sạch xóm Là Bo – Tràng Xá, lạc đỏ, hạt sen, đậu quê tuyển chọn, nước tinh khiết và đường phèn tự nhiên — không chất bảo quản.",
    usage:
      "Lắc đều trước khi uống, ngon hơn khi dùng lạnh hoặc hâm ấm nhẹ. Hạn sử dụng: 2 - 3 ngày (bảo quản trong ngăn mát tủ lạnh).",
    storage: "Bảo quản trong ngăn mát tủ lạnh (2–5°C), sử dụng tốt nhất trong 2 - 3 ngày, không để nhiệt độ phòng quá lâu.",
    hotline: "0817822301",
  },
];
