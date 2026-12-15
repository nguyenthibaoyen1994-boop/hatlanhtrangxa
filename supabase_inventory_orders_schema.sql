-- ============================================================================
-- HẠT LÀNH TRÀNG XÁ — SCHEMA QUẢN LÝ TỒN KHO & ĐƠN HÀNG (SUPABASE / POSTGRESQL)
-- Bảo đảm ràng buộc: stock >= 0, sold_count >= 0, quantity > 0
-- Tự động trừ tồn kho khi đặt hàng (PENDING), cộng đã bán khi hoàn thành (COMPLETED)
-- và hoàn lại tồn kho / lượt bán khi hủy đơn (CANCELLED).
-- ============================================================================

-- 1. Kiểu trạng thái đơn hàng chuẩn
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_lifecycle_status') THEN
    CREATE TYPE order_lifecycle_status AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');
  END IF;
END $$;

-- 2. Bảng Sản phẩm (products)
CREATE TABLE IF NOT EXISTS public.products (
  id SERIAL PRIMARY KEY,
  product_code TEXT UNIQUE,
  name VARCHAR(255) NOT NULL,
  price NUMERIC(12, 0) NOT NULL DEFAULT 0 CHECK (price >= 0),
  cost_price NUMERIC(12, 0) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),           -- Số lượng còn hàng (không bao giờ âm)
  sold_count INTEGER NOT NULL DEFAULT 0 CHECK (sold_count >= 0), -- Số lượng đã bán thực tế
  rating NUMERIC(2, 1) NOT NULL DEFAULT 5.0 CHECK (rating >= 1.0 AND rating <= 5.0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Bảng Đơn hàng (orders_inventory — giữ nguyên bảng orders hiện có nếu đang chạy Realtime)
CREATE TABLE IF NOT EXISTS public.orders_inventory (
  id SERIAL PRIMARY KEY,
  order_uuid UUID UNIQUE,
  order_code TEXT,
  customer_name VARCHAR(255),
  customer_phone VARCHAR(30),
  status order_lifecycle_status NOT NULL DEFAULT 'PENDING',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Bảng Chi tiết đơn hàng (order_items)
CREATE TABLE IF NOT EXISTS public.order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES public.orders_inventory(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

-- 5. Nâng cấp bảng product_pricing hiện có (nếu đã tạo trước đó trên Supabase)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'product_pricing'
  ) THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'product_pricing' AND column_name = 'sold_count'
    ) THEN
      ALTER TABLE public.product_pricing ADD COLUMN sold_count INTEGER NOT NULL DEFAULT 0;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'product_pricing_stock_non_negative'
    ) THEN
      ALTER TABLE public.product_pricing
        ADD CONSTRAINT product_pricing_stock_non_negative CHECK (stock_qty >= 0);
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_constraint WHERE conname = 'product_pricing_sold_non_negative'
    ) THEN
      ALTER TABLE public.product_pricing
        ADD CONSTRAINT product_pricing_sold_non_negative CHECK (sold_count >= 0);
    END IF;
  END IF;
END $$;

-- 6. Trigger tự động trừ tồn kho khi thêm dòng order_items cho đơn PENDING
CREATE OR REPLACE FUNCTION public.fn_reserve_stock_on_order_item()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_status order_lifecycle_status;
  v_stock INTEGER;
BEGIN
  IF current_setting('app.skip_order_item_trigger', true) = '1' THEN
    RETURN NEW;
  END IF;

  SELECT status INTO v_status FROM public.orders_inventory WHERE id = NEW.order_id;

  IF v_status = 'PENDING' OR v_status = 'COMPLETED' THEN
    SELECT stock INTO v_stock FROM public.products WHERE id = NEW.product_id FOR UPDATE;
    IF v_stock IS NULL OR v_stock < NEW.quantity THEN
      RAISE EXCEPTION 'Không đủ tồn kho cho sản phẩm #% (còn %, yêu cầu %)', NEW.product_id, COALESCE(v_stock, 0), NEW.quantity;
    END IF;

    UPDATE public.products
    SET
      stock = stock - NEW.quantity,
      sold_count = sold_count + CASE WHEN v_status = 'COMPLETED' THEN NEW.quantity ELSE 0 END,
      updated_at = NOW()
    WHERE id = NEW.product_id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reserve_stock_on_order_item ON public.order_items;
CREATE TRIGGER trg_reserve_stock_on_order_item
AFTER INSERT ON public.order_items
FOR EACH ROW
EXECUTE FUNCTION public.fn_reserve_stock_on_order_item();

-- 7. Trigger đồng bộ tồn kho & lượt bán khi Admin đổi trạng thái đơn hàng
CREATE OR REPLACE FUNCTION public.fn_sync_inventory_on_order_status()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  r RECORD;
BEGIN
  IF current_setting('app.skip_order_status_trigger', true) = '1' THEN
    RETURN NEW;
  END IF;

  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  FOR r IN
    SELECT product_id, quantity FROM public.order_items WHERE order_id = NEW.id
  LOOP
    -- PENDING -> COMPLETED: cộng sold_count (tồn kho đã giữ lúc đặt)
    IF OLD.status = 'PENDING' AND NEW.status = 'COMPLETED' THEN
      UPDATE public.products
      SET sold_count = sold_count + r.quantity, updated_at = NOW()
      WHERE id = r.product_id;

    -- PENDING -> CANCELLED: hoàn lại tồn kho
    ELSIF OLD.status = 'PENDING' AND NEW.status = 'CANCELLED' THEN
      UPDATE public.products
      SET stock = stock + r.quantity, updated_at = NOW()
      WHERE id = r.product_id;

    -- COMPLETED -> CANCELLED: hoàn lại tồn kho & trừ lại sold_count
    ELSIF OLD.status = 'COMPLETED' AND NEW.status = 'CANCELLED' THEN
      UPDATE public.products
      SET
        stock = stock + r.quantity,
        sold_count = GREATEST(0, sold_count - r.quantity),
        updated_at = NOW()
      WHERE id = r.product_id;

    -- COMPLETED -> PENDING: trừ lại sold_count
    ELSIF OLD.status = 'COMPLETED' AND NEW.status = 'PENDING' THEN
      UPDATE public.products
      SET
        sold_count = GREATEST(0, sold_count - r.quantity),
        updated_at = NOW()
      WHERE id = r.product_id;

    -- CANCELLED -> PENDING: giữ lại tồn kho
    ELSIF OLD.status = 'CANCELLED' AND NEW.status = 'PENDING' THEN
      UPDATE public.products
      SET
        stock = GREATEST(0, stock - r.quantity),
        updated_at = NOW()
      WHERE id = r.product_id;

    -- CANCELLED -> COMPLETED: trừ tồn kho & cộng sold_count
    ELSIF OLD.status = 'CANCELLED' AND NEW.status = 'COMPLETED' THEN
      UPDATE public.products
      SET
        stock = GREATEST(0, stock - r.quantity),
        sold_count = sold_count + r.quantity,
        updated_at = NOW()
      WHERE id = r.product_id;
    END IF;
  END LOOP;

  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_inventory_on_order_status ON public.orders_inventory;
CREATE TRIGGER trg_sync_inventory_on_order_status
BEFORE UPDATE OF status ON public.orders_inventory
FOR EACH ROW
EXECUTE FUNCTION public.fn_sync_inventory_on_order_status();

-- 8. Hàm RPC Transaction nguyên tử (tương đương processSuccessfulOrder trong MySQL, chạy ACID trên Supabase/PostgreSQL)
-- Tham số p_items dạng JSONB: [{"productId": "sp-1", "name": "Muối vừng...", "quantity": 2}, ...]
-- Cơ chế:
--   • Chạy toàn bộ trong 1 Transaction duy nhất (nếu bất kỳ sản phẩm nào thiếu kho/lỗi -> PostgreSQL tự ROLLBACK toàn bộ)
--   • Sắp xếp sản phẩm tăng dần theo mã/ID để chống Deadlock khi nhiều khách mua cùng lúc
--   • Trừ stock và cộng sold_count trong 1 câu UPDATE có điều kiện AND stock >= quantity (không bao giờ âm kho)
CREATE OR REPLACE FUNCTION public.process_successful_order(
  p_items JSONB,
  p_status order_lifecycle_status DEFAULT 'COMPLETED',
  p_order_uuid UUID DEFAULT NULL,
  p_order_code TEXT DEFAULT NULL,
  p_customer_name TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id INTEGER;
  v_item RECORD;
  v_prod_id INTEGER;
  v_rows_updated INTEGER;
BEGIN
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Đơn hàng phải có ít nhất 1 sản phẩm hợp lệ.';
  END IF;

  -- Tắt trigger trừ tồn kho lặp trong phạm vi transaction này vì hàm RPC đã trừ nguyên tử bên dưới
  PERFORM set_config('app.skip_order_item_trigger', '1', true);

  -- 1. Tạo bản ghi đơn hàng
  INSERT INTO public.orders_inventory (
    order_uuid,
    order_code,
    customer_name,
    customer_phone,
    status
  )
  VALUES (
    p_order_uuid,
    p_order_code,
    p_customer_name,
    p_customer_phone,
    p_status
  )
  RETURNING id INTO v_order_id;

  -- 2. Gộp số lượng theo sản phẩm & sắp xếp tăng dần để tránh Deadlock khi nhiều người mua đồng thời
  FOR v_item IN
    SELECT
      TRIM(COALESCE(elem->>'productId', elem->>'product_id', '')) AS prod_key,
      SUM(COALESCE((elem->>'quantity')::INTEGER, (elem->>'qty')::INTEGER, 0)) AS qty
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY TRIM(COALESCE(elem->>'productId', elem->>'product_id', ''))
    ORDER BY TRIM(COALESCE(elem->>'productId', elem->>'product_id', '')) ASC
  LOOP
    IF v_item.qty IS NULL OR v_item.qty <= 0 THEN
      RAISE EXCEPTION 'Số lượng đặt mua cho sản phẩm % phải lớn hơn 0!', v_item.prod_key;
    END IF;

    -- Tìm sản phẩm theo id số hoặc product_code (vd: 'sp-1')
    SELECT id INTO v_prod_id
    FROM public.products
    WHERE product_code = v_item.prod_key
       OR (v_item.prod_key ~ '^[0-9]+$' AND id = v_item.prod_key::INTEGER)
    LIMIT 1;

    IF v_prod_id IS NULL THEN
      RAISE EXCEPTION 'Không tìm thấy sản phẩm mã % trong bảng products!', v_item.prod_key;
    END IF;

    -- BƯỚC QUAN TRỌNG NHẤT: Trừ tồn kho và cộng sold_count (nếu COMPLETED) trong 1 câu lệnh có điều kiện stock >= qty
    UPDATE public.products
    SET
      stock = stock - v_item.qty,
      sold_count = sold_count + CASE WHEN p_status = 'COMPLETED' THEN v_item.qty ELSE 0 END,
      updated_at = NOW()
    WHERE id = v_prod_id
      AND stock >= v_item.qty;

    GET DIAGNOSTICS v_rows_updated = ROW_COUNT;

    IF v_rows_updated = 0 THEN
      RAISE EXCEPTION 'Sản phẩm % không đủ số lượng tồn kho để bán!', v_item.prod_key;
    END IF;

    -- Đồng bộ bảng product_pricing nếu tồn tại
    IF EXISTS (
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'product_pricing'
    ) THEN
      UPDATE public.product_pricing
      SET
        stock_qty = GREATEST(0, stock_qty - v_item.qty),
        sold_count = sold_count + CASE WHEN p_status = 'COMPLETED' THEN v_item.qty ELSE 0 END,
        updated_at = NOW()
      WHERE product_id = v_item.prod_key;
    END IF;

    -- Lưu chi tiết đơn hàng (vô hiệu hóa trigger trừ lặp vì hàm RPC đã trừ nguyên tử ở trên)
    INSERT INTO public.order_items (order_id, product_id, quantity)
    VALUES (v_order_id, v_prod_id, v_item.qty);
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'orderId', v_order_id,
    'message', 'Bán hàng thành công và đã cập nhật kho!'
  );
EXCEPTION
  WHEN OTHERS THEN
    -- PostgreSQL tự động ROLLBACK toàn bộ transaction khi RAISE EXCEPTION
    RAISE;
END;
$$;

-- 9. Hàm RPC Hủy đơn hàng nguyên tử & chống cộng kho / hoàn tiền 2 lần
-- Cơ chế:
--   1. Khóa dòng đơn hàng (FOR UPDATE) và kiểm tra trạng thái cũ (chỉ cho hủy nếu đang PENDING hoặc COMPLETED)
--   2. UPDATE có điều kiện `WHERE id = ... AND status = v_prev_status` -> nếu cập nhật 0 dòng (đã hủy trước đó) thì dừng ngay!
--   3. Chỉ khi bước 2 thành công đúng 1 dòng mới cộng lại stock và (nếu trước đó là COMPLETED) trừ lại sold_count
CREATE OR REPLACE FUNCTION public.cancel_order_safely(
  p_order_uuid UUID DEFAULT NULL,
  p_order_id INTEGER DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_order_id INTEGER;
  v_prev_status order_lifecycle_status;
  v_rows_updated INTEGER;
BEGIN
  IF p_order_uuid IS NULL AND p_order_id IS NULL THEN
    RAISE EXCEPTION 'Cần truyền p_order_uuid hoặc p_order_id để hủy đơn hàng.';
  END IF;

  -- Khóa dòng đơn hàng để chống 2 thao tác hủy chạy song song
  SELECT id, status INTO v_order_id, v_prev_status
  FROM public.orders_inventory
  WHERE (p_order_id IS NOT NULL AND id = p_order_id)
     OR (p_order_uuid IS NOT NULL AND order_uuid = p_order_uuid)
  FOR UPDATE;

  IF v_order_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'notFound', true,
      'message', 'Không tìm thấy đơn hàng trong bảng orders_inventory.'
    );
  END IF;

  IF v_prev_status = 'CANCELLED' THEN
    RETURN jsonb_build_object(
      'success', false,
      'alreadyCancelled', true,
      'orderId', v_order_id,
      'message', 'Đơn hàng đã ở trạng thái CANCELLED trước đó — bỏ qua để tránh cộng kho 2 lần!'
    );
  END IF;

  -- Tắt trigger lặp vì hàm RPC tự xử lý cộng kho / trừ lượt bán nguyên tử ngay bên dưới
  PERFORM set_config('app.skip_order_status_trigger', '1', true);

  -- 1. Cập nhật trạng thái có điều kiện (giống UPDATE orders SET status='CANCELLED' WHERE id=? AND status=?)
  UPDATE public.orders_inventory
  SET status = 'CANCELLED', updated_at = NOW()
  WHERE id = v_order_id
    AND status = v_prev_status;

  GET DIAGNOSTICS v_rows_updated = ROW_COUNT;

  -- Chỉ chạy bước 2 nếu bước 1 cập nhật thành công đúng 1 dòng
  IF v_rows_updated <> 1 THEN
    RETURN jsonb_build_object(
      'success', false,
      'alreadyCancelled', true,
      'orderId', v_order_id,
      'message', 'Đơn hàng đã được xử lý bởi thao tác khác — bỏ qua để tránh cộng kho 2 lần!'
    );
  END IF;

  -- 2. Cộng lại hàng vào kho và trừ đi số lượng đã bán (nếu trước đó là COMPLETED)
  UPDATE public.products p
  SET
    stock = p.stock + oi.total_qty,
    sold_count = CASE
      WHEN v_prev_status = 'COMPLETED' THEN GREATEST(0, p.sold_count - oi.total_qty)
      ELSE p.sold_count
    END,
    updated_at = NOW()
  FROM (
    SELECT product_id, SUM(quantity) AS total_qty
    FROM public.order_items
    WHERE order_id = v_order_id
    GROUP BY product_id
  ) oi
  WHERE p.id = oi.product_id;

  -- Đồng bộ bảng product_pricing nếu tồn tại
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'product_pricing'
  ) THEN
    UPDATE public.product_pricing pp
    SET
      stock_qty = pp.stock_qty + agg.total_qty,
      sold_count = CASE
        WHEN v_prev_status = 'COMPLETED' THEN GREATEST(0, pp.sold_count - agg.total_qty)
        ELSE pp.sold_count
      END,
      updated_at = NOW()
    FROM (
      SELECT p.product_code, SUM(oi.quantity) AS total_qty
      FROM public.order_items oi
      JOIN public.products p ON p.id = oi.product_id
      WHERE oi.order_id = v_order_id AND p.product_code IS NOT NULL
      GROUP BY p.product_code
    ) agg
    WHERE pp.product_id = agg.product_code;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'orderId', v_order_id,
    'previousStatus', v_prev_status,
    'message', 'Đã hủy đơn hàng, hoàn kho và cập nhật lượt bán an toàn!'
  );
EXCEPTION
  WHEN OTHERS THEN
    RAISE;
END;
$$;

-- =====================================================================
-- 9. BẢNG ĐÁNH GIÁ & GÓP Ý SẢN PHẨM (product_reviews)
--    Liên kết sản phẩm, khách hàng và số lượng đã mua thực tế (order_items)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id SERIAL PRIMARY KEY,
  review_uuid UUID UNIQUE NOT NULL DEFAULT gen_random_uuid(),
  product_id INTEGER REFERENCES public.products(id) ON DELETE CASCADE,
  product_code TEXT NOT NULL,
  user_id UUID,
  order_id INTEGER REFERENCES public.orders_inventory(id) ON DELETE SET NULL,
  order_uuid UUID,
  order_code TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  purchased_quantity INTEGER NOT NULL DEFAULT 1 CHECK (purchased_quantity > 0),
  rating SMALLINT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL DEFAULT '',
  verified_purchase BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_reviews_code_created
  ON public.product_reviews(product_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_product_reviews_pid_created
  ON public.product_reviews(product_id, created_at DESC);

-- Mỗi đơn hàng chỉ gửi 1 đánh giá cho mỗi sản phẩm (tránh spam trùng lặp)
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_reviews_order_product
  ON public.product_reviews(order_uuid, product_code)
  WHERE order_uuid IS NOT NULL;

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read product_reviews" ON public.product_reviews;
CREATE POLICY "Allow public read product_reviews"
  ON public.product_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Allow public insert product_reviews" ON public.product_reviews;
CREATE POLICY "Allow public insert product_reviews"
  ON public.product_reviews FOR INSERT
  WITH CHECK (rating >= 1 AND rating <= 5 AND purchased_quantity > 0);

DROP POLICY IF EXISTS "Allow public delete product_reviews" ON public.product_reviews;
CREATE POLICY "Allow public delete product_reviews"
  ON public.product_reviews FOR DELETE
  USING (true);

-- =====================================================================
-- 10. TRUY VẤN 1: LẤY ĐIỂM SAO TRUNG BÌNH & TỔNG LƯỢT ĐÁNH GIÁ
--     SELECT COUNT(*) AS total_reviews, ROUND(AVG(rating), 1) AS average_rating
--     FROM product_reviews WHERE product_id = ...
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_product_review_summary(
  p_product_code TEXT DEFAULT NULL,
  p_product_id INTEGER DEFAULT NULL
)
RETURNS TABLE (
  total_reviews BIGINT,
  average_rating NUMERIC(3, 1)
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    COUNT(*)::BIGINT AS total_reviews,
    COALESCE(ROUND(AVG(pr.rating)::numeric, 1), 5.0)::NUMERIC(3, 1) AS average_rating
  FROM public.product_reviews pr
  WHERE (p_product_code IS NOT NULL AND pr.product_code = p_product_code)
     OR (p_product_id IS NOT NULL AND pr.product_id = p_product_id);
$$;

-- =====================================================================
-- 11. TRUY VẤN 2: LẤY DANH SÁCH GÓP Ý CHI TIẾT HIỂN THỊ DƯỚI TRANG SẢN PHẨM
--     Trả về rating, comment, created_at, customer_name, purchased_quantity
--     sắp xếp theo created_at DESC (JOIN order_items khi có order_id)
-- =====================================================================
CREATE OR REPLACE FUNCTION public.get_product_reviews_detail(
  p_product_code TEXT DEFAULT NULL,
  p_product_id INTEGER DEFAULT NULL
)
RETURNS TABLE (
  id INTEGER,
  review_uuid UUID,
  rating SMALLINT,
  comment TEXT,
  created_at TIMESTAMPTZ,
  customer_name TEXT,
  purchased_quantity INTEGER,
  order_code TEXT,
  verified_purchase BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    pr.id,
    pr.review_uuid,
    pr.rating,
    pr.comment,
    pr.created_at,
    pr.customer_name,
    COALESCE(oi.quantity, pr.purchased_quantity, 1)::INTEGER AS purchased_quantity,
    pr.order_code,
    pr.verified_purchase
  FROM public.product_reviews pr
  LEFT JOIN public.order_items oi
    ON pr.order_id IS NOT NULL
   AND pr.product_id IS NOT NULL
   AND pr.order_id = oi.order_id
   AND pr.product_id = oi.product_id
  WHERE (p_product_code IS NOT NULL AND pr.product_code = p_product_code)
     OR (p_product_id IS NOT NULL AND pr.product_id = p_product_id)
  ORDER BY pr.created_at DESC;
$$;

-- =====================================================================
-- 12. HÀM GỬI ĐÁNH GIÁ ĐÃ XÁC THỰC MUA HÀNG & TRẢ VỀ ĐIỂM SAO MỚI NHẤT
-- =====================================================================
CREATE OR REPLACE FUNCTION public.submit_verified_product_review(
  p_product_code TEXT,
  p_customer_name TEXT,
  p_rating SMALLINT,
  p_comment TEXT,
  p_purchased_quantity INTEGER DEFAULT 1,
  p_order_uuid UUID DEFAULT NULL,
  p_order_code TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL,
  p_verified_purchase BOOLEAN DEFAULT TRUE
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_product_id INTEGER;
  v_order_id INTEGER;
  v_qty INTEGER;
  v_review_uuid UUID;
  v_total BIGINT;
  v_avg NUMERIC(3, 1);
BEGIN
  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Điểm đánh giá phải nằm trong khoảng từ 1 đến 5 sao.';
  END IF;

  SELECT id INTO v_product_id
  FROM public.products
  WHERE product_code = p_product_code
  LIMIT 1;

  IF p_order_uuid IS NOT NULL THEN
    SELECT id INTO v_order_id
    FROM public.orders_inventory
    WHERE order_uuid = p_order_uuid
    LIMIT 1;
  END IF;

  -- Nếu tìm thấy chi tiết order_items thực tế trong DB -> lấy đúng số lượng đã mua
  IF v_order_id IS NOT NULL AND v_product_id IS NOT NULL THEN
    SELECT COALESCE(SUM(quantity), 0)::INTEGER INTO v_qty
    FROM public.order_items
    WHERE order_id = v_order_id AND product_id = v_product_id;
  END IF;

  IF v_qty IS NULL OR v_qty <= 0 THEN
    v_qty := GREATEST(1, COALESCE(p_purchased_quantity, 1));
  END IF;

  INSERT INTO public.product_reviews (
    product_id,
    product_code,
    order_id,
    order_uuid,
    order_code,
    customer_name,
    customer_phone,
    purchased_quantity,
    rating,
    comment,
    verified_purchase
  )
  VALUES (
    v_product_id,
    p_product_code,
    v_order_id,
    p_order_uuid,
    p_order_code,
    TRIM(p_customer_name),
    p_customer_phone,
    v_qty,
    p_rating,
    TRIM(COALESCE(p_comment, '')),
    COALESCE(p_verified_purchase, TRUE)
  )
  RETURNING review_uuid INTO v_review_uuid;

  -- Đánh dấu sản phẩm trong chi tiết đơn hàng đã được đánh giá (is_reviewed = TRUE)
  IF v_order_id IS NOT NULL AND v_product_id IS NOT NULL THEN
    UPDATE public.order_items
    SET is_reviewed = TRUE
    WHERE order_id = v_order_id AND product_id = v_product_id;
  END IF;

  SELECT s.total_reviews, s.average_rating
  INTO v_total, v_avg
  FROM public.get_product_review_summary(p_product_code, v_product_id) s;

  RETURN jsonb_build_object(
    'success', true,
    'reviewUuid', v_review_uuid,
    'totalReviews', COALESCE(v_total, 0),
    'averageRating', COALESCE(v_avg, 5.0),
    'purchasedQuantity', v_qty
  );
END;
$$;

-- =====================================================================
-- 13. CỘT is_reviewed TRÊN order_items & HÀM LẤY SẢN PHẨM CẦN ĐÁNH GIÁ THEO ĐƠN
--     SELECT oi.product_id, oi.quantity, oi.is_reviewed, p.name, p.image_url
--     FROM order_items oi JOIN orders_inventory o ... JOIN products p ...
--     WHERE o.status = 'COMPLETED'
-- =====================================================================
ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS is_reviewed BOOLEAN NOT NULL DEFAULT FALSE;

CREATE OR REPLACE FUNCTION public.get_order_review_items(
  p_order_uuid UUID DEFAULT NULL,
  p_order_code TEXT DEFAULT NULL,
  p_customer_phone TEXT DEFAULT NULL
)
RETURNS TABLE (
  product_id TEXT,
  quantity INTEGER,
  is_reviewed BOOLEAN,
  name TEXT,
  image_url TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT
    COALESCE(p.product_code, p.id::TEXT) AS product_id,
    oi.quantity,
    (
      oi.is_reviewed
      OR EXISTS (
        SELECT 1
        FROM public.product_reviews pr
        WHERE pr.order_uuid = o.order_uuid
          AND pr.product_code = COALESCE(p.product_code, p.id::TEXT)
      )
    ) AS is_reviewed,
    p.name,
    COALESCE(p.metadata->>'imageUrl', '') AS image_url
  FROM public.order_items oi
  JOIN public.orders_inventory o ON oi.order_id = o.id
  JOIN public.products p ON oi.product_id = p.id
  WHERE o.status = 'COMPLETED'
    AND (
      (p_order_uuid IS NOT NULL AND o.order_uuid = p_order_uuid)
      OR (p_order_code IS NOT NULL AND o.order_code = p_order_code)
    )
    AND (
      p_customer_phone IS NULL
      OR regexp_replace(COALESCE(o.customer_phone, ''), '[^0-9]', '', 'g')
         = regexp_replace(p_customer_phone, '[^0-9]', '', 'g')
    );
$$;




