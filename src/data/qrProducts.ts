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
}

export const DEFAULT_PRODUCTION_ADDRESS =
  "Trường THCS Tràng Xá – Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên";

export const SAMPLE_TRACE_PRODUCTS: ProductTraceInfo[] = [
  {
    id: "muoi-vung-500g",
    code: "HLTX-MV500",
    name: "Muối Vừng Truyền Thống Tràng Xá (500g)",
    batchCode: "LO-202612-DB01",
    mfgDate: "12/12/2026",
    expiryDate: "12/06/2027",
    price: 55000,
    weight: "500g",
    origin: "Vừng và lạc tuyển chọn từ vùng nguyên liệu địa phương xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Vừng đen/trắng rang chín tuyển chọn (72%), lạc nhân rang bùi (18%), muối hạt sạch tinh chế (8%), gia vị tự nhiên vừa ăn (2%). Không chất bảo quản tổng hợp.",
    usage:
      "Dùng trực tiếp ăn kèm cơm nóng, xôi, bánh chưng, rau luộc hoặc trộn salad. Có thể giã thêm tùy khẩu vị gia đình.",
    storage: "Đậy kín nắp sau khi mở, bảo quản nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.",
    hotline: "0817822301",
  },
  {
    id: "bot-ngu-coc-500g",
    code: "HLTX-NC500",
    name: "Bột Ngũ Cốc Dinh Dưỡng Hạt Lành (500g)",
    batchCode: "LO-202612-DB02",
    mfgDate: "14/12/2026",
    expiryDate: "14/06/2027",
    price: 85000,
    weight: "500g",
    origin: "Các loại hạt đậu, vừng và hạt dinh dưỡng chọn lọc, chế biến tại Phân hiệu Đông Bo, xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Đỗ xanh, đỗ đen xanh lòng, hạt sen, mè đen, yến mạch/hạt dinh dưỡng rang chín xay mịn. Không phẩm màu nhân tạo.",
    usage:
      "Pha 3–4 muỗng bột (khoảng 25–30g) với 200ml nước ấm (60°C–80°C), khuấy đều cho tan. Có thể thêm sữa đặc, đường phèn hoặc mật ong tùy thích; uống nóng hoặc thêm đá.",
    storage: "Kéo kín miệng túi/hộp sau khi dùng, để nơi khô thoáng; nên sử dụng trong vòng 30 ngày sau khi mở gói.",
    hotline: "0817822301",
  },
  {
    id: "keo-lac-truyen-thong",
    code: "HLTX-KL01",
    name: "Kẹo Lạc Giòn Tan Truyền Thống",
    batchCode: "LO-202612-DB03",
    mfgDate: "15/12/2026",
    expiryDate: "15/03/2027",
    price: 35000,
    weight: "250g",
    origin: "Lạc nhân và vừng thơm tuyển chọn, thực hiện theo quy trình dự án khởi nghiệp học sinh tại xã Tràng Xá, tỉnh Thái Nguyên.",
    productionAddress: DEFAULT_PRODUCTION_ADDRESS,
    ingredients:
      "Lạc nhân rang giòn (48%), đường mía, mạch nha, vừng rang thơm, một chút muối tinh cân vị và gừng/vani tự nhiên.",
    usage:
      "Dùng ăn vặt trực tiếp, thưởng thức cùng trà xanh Thái Nguyên để tăng hương vị bùi ngọt, giòn tan.",
    storage: "Bảo quản nơi khô ráo, thoáng mát, tránh nơi ẩm ướt hoặc nắng chiếu trực tiếp để giữ độ giòn.",
    hotline: "0817822301",
  },
];
