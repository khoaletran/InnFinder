-- Composite indexes for paginated list sorting (WHERE + ORDER BY ... DESC)
CREATE INDEX IF NOT EXISTS idx_pt_trang_thai_thoi_gian_dang
    ON phong_tro (trang_thai, thoi_gian_dang DESC);

CREATE INDEX IF NOT EXISTS idx_gd_ngay_giao_dich
    ON giao_dich (ngay_giao_dich DESC);

CREATE INDEX IF NOT EXISTS idx_gd_trang_thai_ngay
    ON giao_dich (trang_thai, ngay_giao_dich DESC);

CREATE INDEX IF NOT EXISTS idx_pdl_trang_thai_thoi_gian_dat
    ON phieu_dat_lich (trang_thai, thoi_gian_dat DESC);

CREATE INDEX IF NOT EXISTS idx_pdl_thoi_gian_dat
    ON phieu_dat_lich (thoi_gian_dat DESC);

CREATE INDEX IF NOT EXISTS idx_pkn_trang_thai_ngay_gui
    ON phieu_khieu_nai (trang_thai, ngay_gui DESC);

CREATE INDEX IF NOT EXISTS idx_dg_diem_ngay
    ON danh_gia (diem, ngay_danh_gia DESC);

CREATE INDEX IF NOT EXISTS idx_dg_ngay
    ON danh_gia (ngay_danh_gia DESC);
