-- ============================================================================
-- DE TAI 1: HE THONG QUAN LY PHUONG TIEN CONG VU - HOC VIEN KT&CN AN NINH (T07)
-- Pha 1: Supabase PostgreSQL Schema (12 bang + btree_gist chong trung lich)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 1. DON VI (25 don vi T07: BGD, Van phong, 8 Phong, 11 Khoa, 2 Trung tam, 2 To chuc)
CREATE TABLE IF NOT EXISTS don_vi (
    ma_don_vi      SERIAL PRIMARY KEY,
    ma_ky_hieu     VARCHAR(30)  NOT NULL UNIQUE,
    nhom           VARCHAR(80)  NOT NULL DEFAULT 'Khác',
    ten_don_vi     VARCHAR(180) NOT NULL,
    so_dien_thoai  VARCHAR(30),
    ghi_chu        TEXT,
    ngay_tao       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. VAI TRO (10 ma vai tro phan quyen chat theo Use Case)
CREATE TABLE IF NOT EXISTS vai_tro (
    ma_vai_tro     SERIAL PRIMARY KEY,
    ma_code        VARCHAR(30)  NOT NULL UNIQUE,
    ten_vai_tro    VARCHAR(120) NOT NULL,
    mo_ta          TEXT
);

-- 3. NGUOI DUNG (Khoa cung ma_don_vi & ma_vai_tro theo tai khoan that)
CREATE TABLE IF NOT EXISTS nguoi_dung (
    ma_nguoi_dung  SERIAL PRIMARY KEY,
    ma_don_vi      INT          NOT NULL REFERENCES don_vi(ma_don_vi),
    ma_vai_tro     INT          NOT NULL REFERENCES vai_tro(ma_vai_tro),
    ho_ten         VARCHAR(120) NOT NULL,
    chuc_vu        VARCHAR(120),
    so_dien_thoai  VARCHAR(30),
    ten_dang_nhap  VARCHAR(60)  NOT NULL UNIQUE,
    mat_khau_bam   TEXT         NOT NULL,
    trang_thai     VARCHAR(20)  NOT NULL DEFAULT 'HOAT_DONG'
                   CHECK (trang_thai IN ('HOAT_DONG', 'BI_KHOA')),
    ngay_tao       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 4. PHUONG TIEN (16 xe: 4x7 cho, 2x45, 3x29, 3xthung, 2xcuu thuong, 2x4 cho)
CREATE TABLE IF NOT EXISTS phuong_tien (
    ma_xe            SERIAL PRIMARY KEY,
    bien_kiem_soat   VARCHAR(25)   NOT NULL UNIQUE,
    loai_xe          VARCHAR(120)  NOT NULL,
    so_cho           SMALLINT      NOT NULL CHECK (so_cho > 0),
    loai_nhien_lieu  VARCHAR(40)   NOT NULL DEFAULT 'Dầu Diesel',
    dinh_muc         NUMERIC(5,2)  NOT NULL CHECK (dinh_muc > 0),
    so_km_hien_tai   NUMERIC(10,1) NOT NULL DEFAULT 0 CHECK (so_km_hien_tai >= 0),
    ma_thiet_bi_iot  VARCHAR(50)   UNIQUE,
    device_key_hash  TEXT,
    cert_status      VARCHAR(20)   NOT NULL DEFAULT 'HIEU_LUC'
                     CHECK (cert_status IN ('HIEU_LUC', 'DA_THU_HOI', 'CHUA_GAN')),
    han_dang_kiem    DATE,
    trang_thai       VARCHAR(20)   NOT NULL DEFAULT 'SAN_SANG'
                     CHECK (trang_thai IN ('SAN_SANG', 'DANG_CHAY', 'BAO_DUONG')),
    che_do_ky_thuat  VARCHAR(30)   DEFAULT NULL
                     CHECK (che_do_ky_thuat IS NULL OR che_do_ky_thuat IN ('RUA_XE', 'DO_XANG', 'BAO_DUONG', 'DANG_KIEM')),
    ngay_tao         TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- 5. LAI XE
CREATE TABLE IF NOT EXISTS lai_xe (
    ma_lai_xe      SERIAL PRIMARY KEY,
    ma_nguoi_dung  INT          UNIQUE REFERENCES nguoi_dung(ma_nguoi_dung) ON DELETE SET NULL,
    ho_ten         VARCHAR(120) NOT NULL,
    so_dien_thoai  VARCHAR(30),
    hang_gplx      VARCHAR(10)  NOT NULL,
    han_gplx       DATE,
    trang_thai     VARCHAR(20)  NOT NULL DEFAULT 'SAN_SANG'
                   CHECK (trang_thai IN ('SAN_SANG', 'DANG_CHAY', 'NGHI_PHEP'))
);

-- 6. PHIEU DE XUAT (Phan I Lenh dieu xe)
CREATE TABLE IF NOT EXISTS phieu_de_xuat (
    ma_phieu               SERIAL PRIMARY KEY,
    so_phieu               VARCHAR(30)  NOT NULL UNIQUE,
    ma_don_vi              INT          NOT NULL REFERENCES don_vi(ma_don_vi),
    ma_nguoi_de_nghi       INT          NOT NULL REFERENCES nguoi_dung(ma_nguoi_dung),
    ten_nguoi_de_nghi      VARCHAR(120),
    lanh_dao_tiep_nhan     VARCHAR(160),
    so_dien_thoai_lien_he  VARCHAR(30),
    noi_dung_cong_tac      TEXT         NOT NULL,
    so_xe                  SMALLINT     NOT NULL DEFAULT 1 CHECK (so_xe > 0),
    so_cho                 SMALLINT     NOT NULL DEFAULT 7 CHECK (so_cho > 0),
    so_nguoi               SMALLINT     NOT NULL DEFAULT 2 CHECK (so_nguoi > 0),
    tg_di_du_kien          TIMESTAMPTZ  NOT NULL,
    tg_ve_du_kien          TIMESTAMPTZ  NOT NULL,
    lo_trinh_di            TEXT         NOT NULL,
    lo_trinh_ve            TEXT         NOT NULL,
    trang_thai             VARCHAR(30)  NOT NULL DEFAULT 'CHO_LD_DON_VI'
                           CHECK (trang_thai IN (
                               'NHAP',
                               'CHO_LD_DON_VI',
                               'CHO_BAN_GIAM_DOC',
                               'DA_DUYET_CHO_XEP',
                               'CHO_LD_PHONG_7',
                               'DA_BAN_HANH',
                               'DANG_THUC_HIEN',
                               'HOAN_THANH',
                               'DA_HUY',
                               'BI_TU_CHOI'
                           )),
    ly_do_tu_choi          TEXT,
    ngay_tao               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_tg_du_kien CHECK (tg_ve_du_kien > tg_di_du_kien)
);

-- 7. LENH DIEU XE (Phan II + Khoa cung chong trung 2 lop btree_gist + 30p dem)
CREATE TABLE IF NOT EXISTS lenh_dieu_xe (
    ma_lenh             SERIAL PRIMARY KEY,
    so_lenh             VARCHAR(30)   NOT NULL UNIQUE,
    ma_phieu            INT           NOT NULL REFERENCES phieu_de_xuat(ma_phieu),
    ma_xe               INT           NOT NULL REFERENCES phuong_tien(ma_xe),
    ma_lai_xe           INT           NOT NULL REFERENCES lai_xe(ma_lai_xe),
    khung_gio           TSTZRANGE     NOT NULL,
    tg_di_thuc_te       TIMESTAMPTZ,
    tg_ve_thuc_te       TIMESTAMPTZ,
    odo_dau             NUMERIC(10,1),
    odo_cuoi            NUMERIC(10,1),
    tong_km_gps         NUMERIC(10,2) NOT NULL DEFAULT 0,
    km_hn               NUMERIC(10,2) NOT NULL DEFAULT 0,
    km_v1               NUMERIC(10,2) NOT NULL DEFAULT 0,
    km_v2               NUMERIC(10,2) NOT NULL DEFAULT 0,
    km_v3               NUMERIC(10,2) NOT NULL DEFAULT 0,
    trang_thai          VARCHAR(30)   NOT NULL DEFAULT 'CHO_LD_PHONG_7'
                        CHECK (trang_thai IN ('CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN', 'HOAN_THANH', 'DA_HUY')),
    da_nhan_thong_bao   BOOLEAN       NOT NULL DEFAULT FALSE,
    ngay_tao            TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    -- Khoa cung muc CSDL chong xep trung 1 xe hoac 1 lai xe trong cung khung gio (kèm 30p dem)
    CONSTRAINT ex_no_vehicle_overlap EXCLUDE USING GIST (
        ma_xe WITH =,
        khung_gio WITH &&
    ) WHERE (trang_thai IN ('CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN')),

    CONSTRAINT ex_no_driver_overlap EXCLUDE USING GIST (
        ma_lai_xe WITH =,
        khung_gio WITH &&
    ) WHERE (trang_thai IN ('CHO_LD_PHONG_7', 'DA_BAN_HANH', 'DANG_THUC_HIEN'))
);

-- 8. PHE DUYET (Luu vet 4 cap ky: LD_DON_VI -> BAN_GIAM_DOC -> PHONG_7 -> LD_PHONG_7)
CREATE TABLE IF NOT EXISTS phe_duyet (
    ma_phe_duyet   SERIAL PRIMARY KEY,
    ma_phieu       INT          NOT NULL REFERENCES phieu_de_xuat(ma_phieu) ON DELETE CASCADE,
    ma_lenh        INT          REFERENCES lenh_dieu_xe(ma_lenh) ON DELETE SET NULL,
    ma_nguoi_duyet INT          NOT NULL REFERENCES nguoi_dung(ma_nguoi_dung),
    cap_duyet      VARCHAR(30)  NOT NULL,
    ket_qua        VARCHAR(30)  NOT NULL,
    y_kien         TEXT,
    thoi_gian      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 9. HANH TRINH GPS (Chi gan ma_lenh khi xe dang chay cong vu)
CREATE TABLE IF NOT EXISTS hanh_trinh_gps (
    id              BIGSERIAL PRIMARY KEY,
    thoi_gian_utc   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    ma_thiet_bi     VARCHAR(50)   NOT NULL,
    ma_xe           INT           NOT NULL REFERENCES phuong_tien(ma_xe),
    ma_lenh         INT           REFERENCES lenh_dieu_xe(ma_lenh),
    vi_do           DOUBLE PRECISION NOT NULL,
    kinh_do         DOUBLE PRECISION NOT NULL,
    van_toc         NUMERIC(6,2)  NOT NULL DEFAULT 0,
    trang_thai_acc  BOOLEAN       NOT NULL DEFAULT FALSE,
    phanh_gap       BOOLEAN       NOT NULL DEFAULT FALSE
);

CREATE INDEX IF NOT EXISTS idx_gps_xe_time ON hanh_trinh_gps (ma_xe, thoi_gian_utc DESC);
CREATE INDEX IF NOT EXISTS idx_gps_lenh    ON hanh_trinh_gps (ma_lenh);

-- 10. CAP NHIEN LIEU (Luu path anh hoa don tren Supabase Storage + trang thai ke toan)
CREATE TABLE IF NOT EXISTS cap_nhien_lieu (
    ma_cap            SERIAL PRIMARY KEY,
    ma_xe             INT           NOT NULL REFERENCES phuong_tien(ma_xe),
    ma_lenh           INT           REFERENCES lenh_dieu_xe(ma_lenh),
    ngay_do           DATE          NOT NULL,
    so_lit            NUMERIC(8,2)  NOT NULL CHECK (so_lit > 0),
    thanh_tien        NUMERIC(14,0) NOT NULL CHECK (thanh_tien >= 0),
    odo_luc_do        NUMERIC(10,1),
    dinh_muc_du_kien  NUMERIC(8,2),
    chenh_lech_pct    NUMERIC(6,2)  NOT NULL DEFAULT 0,
    invoice_path      TEXT,
    trang_thai_kt     VARCHAR(30)   NOT NULL DEFAULT 'CHO_QUYET_TOAN'
                      CHECK (trang_thai_kt IN ('CHO_QUYET_TOAN', 'DA_QUYET_TOAN', 'YEU_CAU_GIAI_TRINH')),
    ghi_chu           TEXT,
    ngay_tao          TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- 11. BAO DUONG
CREATE TABLE IF NOT EXISTS bao_duong (
    ma_bao_duong   SERIAL PRIMARY KEY,
    ma_xe          INT           NOT NULL REFERENCES phuong_tien(ma_xe),
    loai_hang_muc  VARCHAR(80)   NOT NULL,
    ngay_lam       DATE          NOT NULL,
    noi_dung       TEXT          NOT NULL,
    chi_phi        NUMERIC(14,0) NOT NULL DEFAULT 0,
    han_lan_toi    DATE,
    trang_thai_kt  VARCHAR(30)   NOT NULL DEFAULT 'CHO_QUYET_TOAN'
                   CHECK (trang_thai_kt IN ('CHO_QUYET_TOAN', 'DA_QUYET_TOAN'))
);

-- 12A. NHAT KY HE THONG (Chuoi bam SHA-256 chong sua xoa)
CREATE TABLE IF NOT EXISTS nhat_ky_he_thong (
    ma_nhat_ky      BIGSERIAL PRIMARY KEY,
    ma_nguoi_dung   INT          REFERENCES nguoi_dung(ma_nguoi_dung),
    ten_nguoi_dung  VARCHAR(120),
    thao_tac        VARCHAR(80)  NOT NULL,
    doi_tuong       VARCHAR(120) NOT NULL,
    chi_tiet        TEXT,
    dia_chi_ip      VARCHAR(64),
    thoi_gian       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    ma_bam_truoc    CHAR(64)     NOT NULL,
    ma_bam_hien_tai CHAR(64)     NOT NULL
);

-- 12B. CAU HINH HE THONG (Gia xang Petrolimex hien tai, nguong 15%, dinh muc)
CREATE TABLE IF NOT EXISTS cau_hinh_he_thong (
    khoa         VARCHAR(60) PRIMARY KEY,
    gia_tri      JSONB       NOT NULL,
    cap_nhat_luc TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
