-- ============================================================================
-- DE TAI 1: HE THONG QUAN LY, DIEU PHOI VA GIAM SAT PHUONG TIEN CONG VU IoT
-- Database Schema chuan hoa theo mau LENH DIEU XE (Hoc vien KT&CN An ninh - T07)
-- PostgreSQL 16 + PostGIS + TimescaleDB + btree_gist + pgcrypto
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- CUM 1: DANH MUC NEN TANG (units, users, vehicles, drivers)
-- ============================================================================

CREATE TABLE IF NOT EXISTS units (
    id          SERIAL PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL UNIQUE,
    name        VARCHAR(150) NOT NULL,
    parent_id   INT          REFERENCES units(id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    unit_id       INT          NOT NULL REFERENCES units(id),
    username      VARCHAR(60)  NOT NULL UNIQUE,
    password_hash TEXT         NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    phone         VARCHAR(20),
    role          VARCHAR(25)  NOT NULL CHECK (role IN (
                      'REQUESTER',        -- Can bo / Don vi de xuat
                      'UNIT_LEADER',      -- Lanh dao Don vi (Chu ky 1 - Phan I)
                      'DIRECTOR',         -- Ban Giam doc (Chu ky 2 - Phan I)
                      'FLEET_COMMANDER',  -- Chi huy Doi xe (Chu ky 3 - Phan II)
                      'DEPT7_LEADER',     -- Lanh dao Phong 7 (Chu ky 4 - Phan II)
                      'DRIVER',           -- Lai xe (Mobile PWA)
                      'ADMIN'             -- Quan tri he thong
                  )),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
    id                   SERIAL PRIMARY KEY,
    unit_id              INT           NOT NULL REFERENCES units(id),
    plate_no             VARCHAR(20)   NOT NULL UNIQUE,
    category             VARCHAR(20)   NOT NULL CHECK (category IN ('EXECUTIVE', 'SHARED', 'SPECIAL')),
    brand_model          VARCHAR(80)   NOT NULL,
    seats                SMALLINT      NOT NULL CHECK (seats > 0),
    fuel_type            VARCHAR(20)   NOT NULL DEFAULT 'GASOLINE_95'
                         CHECK (fuel_type IN ('GASOLINE_95', 'GASOLINE_E5', 'DIESEL', 'ELECTRIC')),
    fuel_norm_l_100km    NUMERIC(5,2)  NOT NULL CHECK (fuel_norm_l_100km > 0),
    idle_norm_l_hour     NUMERIC(4,2)  NOT NULL DEFAULT 1.20 CHECK (idle_norm_l_hour >= 0),
    current_odo_km       NUMERIC(10,1) NOT NULL DEFAULT 0 CHECK (current_odo_km >= 0),
    device_id            VARCHAR(50)   UNIQUE,
    status               VARCHAR(20)   NOT NULL DEFAULT 'READY'
                         CHECK (status IN ('READY', 'DISPATCHED', 'IN_USE', 'MAINTENANCE', 'OUT_OF_SERVICE')),
    inspection_due_date  DATE          NOT NULL,
    next_maint_odo_km    NUMERIC(10,1),
    created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS drivers (
    id              SERIAL PRIMARY KEY,
    unit_id         INT          NOT NULL REFERENCES units(id),
    user_id         INT          UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    full_name       VARCHAR(120) NOT NULL,
    license_no      VARCHAR(30)  NOT NULL UNIQUE,
    license_class   VARCHAR(10)  NOT NULL,
    license_expiry  DATE         NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'AVAILABLE'
                    CHECK (status IN ('AVAILABLE', 'ON_TRIP', 'ON_LEAVE')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- CUM 2: NGHIEP VU PHAN I & PHAN II LENH DIEU XE, NHIEN LIEU & BAO DUONG
-- ============================================================================

CREATE TABLE IF NOT EXISTS trip_requests (
    id                       SERIAL PRIMARY KEY,
    code                     VARCHAR(30)  NOT NULL UNIQUE,
    unit_id                  INT          NOT NULL REFERENCES units(id),
    requester_id             INT          NOT NULL REFERENCES users(id),
    requester_phone          VARCHAR(20),
    purpose                  TEXT         NOT NULL,
    requested_vehicle_count  SMALLINT     NOT NULL DEFAULT 1 CHECK (requested_vehicle_count > 0),
    requested_seats          SMALLINT     NOT NULL CHECK (requested_seats > 0),
    passengers               SMALLINT     NOT NULL CHECK (passengers > 0),
    planned_start            TIMESTAMPTZ  NOT NULL,
    planned_end              TIMESTAMPTZ  NOT NULL,
    outbound_route           TEXT         NOT NULL,  -- Lo trinh dua di
    inbound_route            TEXT         NOT NULL,  -- Lo trinh dua ve
    origin_geom              GEOGRAPHY(POINT, 4326),
    dest_geom                GEOGRAPHY(POINT, 4326),
    is_urgent                BOOLEAN      NOT NULL DEFAULT FALSE,
    status                   VARCHAR(30)  NOT NULL DEFAULT 'DRAFT'
                             CHECK (status IN (
                                 'DRAFT',
                                 'UNIT_PENDING',
                                 'DIRECTOR_PENDING',
                                 'DIRECTOR_APPROVED',
                                 'URGENT_PENDING_APPROVAL',
                                 'REJECTED',
                                 'CANCELLED'
                             )),
    unit_leader_id           INT          REFERENCES users(id), -- Chu ky 1 (Lanh dao Don vi)
    unit_approved_at         TIMESTAMPTZ,
    director_id              INT          REFERENCES users(id), -- Chu ky 2 (Ban Giam doc)
    director_approved_at     TIMESTAMPTZ,
    reject_reason            TEXT,
    created_at               TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_planned_time CHECK (planned_end > planned_start)
);

CREATE TABLE IF NOT EXISTS trip_assignments (
    id                 SERIAL PRIMARY KEY,
    request_id         INT          NOT NULL REFERENCES trip_requests(id),
    vehicle_id         INT          NOT NULL REFERENCES vehicles(id),
    driver_id          INT          NOT NULL REFERENCES drivers(id),
    fleet_commander_id INT          NOT NULL REFERENCES users(id), -- Chu ky 3 (Chi huy Doi xe)
    dept7_leader_id    INT          REFERENCES users(id),          -- Chu ky 4 (Lanh dao Phong 7)
    issued_at          TIMESTAMPTZ,
    reserved_range     TSTZRANGE    NOT NULL,
    actual_start       TIMESTAMPTZ,
    actual_end         TIMESTAMPTZ,
    actual_route       TEXT,
    odo_start          NUMERIC(10,1),
    odo_end            NUMERIC(10,1),
    gps_distance_km    NUMERIC(8,2) NOT NULL DEFAULT 0,
    -- Phan tach km theo muc 6 Phan II Lenh dieu xe T07
    km_hn              NUMERIC(8,2) NOT NULL DEFAULT 0,
    km_v1              NUMERIC(8,2) NOT NULL DEFAULT 0,
    km_v2              NUMERIC(8,2) NOT NULL DEFAULT 0,
    km_v3              NUMERIC(8,2) NOT NULL DEFAULT 0,
    idle_minutes       INT          NOT NULL DEFAULT 0,
    harsh_brake_count  INT          NOT NULL DEFAULT 0,
    anomaly_score      NUMERIC(5,2) NOT NULL DEFAULT 0,
    anomaly_flags      JSONB        NOT NULL DEFAULT '[]'::jsonb,
    status             VARCHAR(20)  NOT NULL DEFAULT 'FLEET_ASSIGNED'
                       CHECK (status IN ('FLEET_ASSIGNED', 'ISSUED', 'IN_PROGRESS', 'COMPLETED', 'INTERRUPTED', 'CANCELLED')),
    created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    -- KHOA CUNG CHONG TRUNG LICH NGUYEN TU CHO CA XE VA LAI XE
    CONSTRAINT no_vehicle_overlap EXCLUDE USING gist (
        vehicle_id WITH =,
        reserved_range WITH &&
    ) WHERE (status IN ('FLEET_ASSIGNED', 'ISSUED', 'IN_PROGRESS')),

    CONSTRAINT no_driver_overlap EXCLUDE USING gist (
        driver_id WITH =,
        reserved_range WITH &&
    ) WHERE (status IN ('FLEET_ASSIGNED', 'ISSUED', 'IN_PROGRESS'))
);

CREATE INDEX IF NOT EXISTS idx_trip_assignments_request ON trip_assignments(request_id);
CREATE INDEX IF NOT EXISTS idx_trip_assignments_status  ON trip_assignments(status);

CREATE TABLE IF NOT EXISTS fuel_logs (
    id               SERIAL PRIMARY KEY,
    vehicle_id       INT           NOT NULL REFERENCES vehicles(id),
    refuel_at        TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    fuel_type        VARCHAR(20)   NOT NULL DEFAULT 'GASOLINE_95',
    liters           NUMERIC(7,2)  NOT NULL CHECK (liters > 0),
    total_cost       NUMERIC(12,0) NOT NULL CHECK (total_cost >= 0),
    odo_at_refuel    NUMERIC(10,1) NOT NULL CHECK (odo_at_refuel >= 0),
    is_full_tank     BOOLEAN       NOT NULL DEFAULT TRUE,
    expected_liters  NUMERIC(7,2),
    deviation_pct    NUMERIC(6,2),
    receipt_url      TEXT,
    created_by       INT           NOT NULL REFERENCES users(id),
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fuel_logs_vehicle_time ON fuel_logs(vehicle_id, refuel_at DESC);

CREATE TABLE IF NOT EXISTS maintenance_logs (
    id             SERIAL PRIMARY KEY,
    vehicle_id     INT           NOT NULL REFERENCES vehicles(id),
    maint_type     VARCHAR(25)   NOT NULL CHECK (maint_type IN ('PERIODIC', 'REPAIR', 'INSPECTION', 'INSURANCE')),
    performed_at   DATE          NOT NULL,
    odo_km         NUMERIC(10,1) NOT NULL CHECK (odo_km >= 0),
    cost           NUMERIC(12,0) NOT NULL DEFAULT 0 CHECK (cost >= 0),
    next_due_km    NUMERIC(10,1),
    next_due_date  DATE,
    note           TEXT,
    created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- CUM 3: DU LIEU IOT CHUOI THOI GIAN & KIEM TOAN BAM CHUOI SHA-256
-- ============================================================================

CREATE TABLE IF NOT EXISTS gps_telemetry (
    time         TIMESTAMPTZ             NOT NULL,
    device_id    VARCHAR(50)             NOT NULL,
    vehicle_id   INT                     NOT NULL REFERENCES vehicles(id),
    trip_id      INT                     REFERENCES trip_assignments(id), -- NULL = ngoai lenh cong vu
    geom         GEOGRAPHY(POINT, 4326)  NOT NULL,
    speed_kmh    REAL                    NOT NULL DEFAULT 0,
    heading      REAL                    NOT NULL DEFAULT 0,
    hdop         REAL                    NOT NULL DEFAULT 1.0,
    acc_on       BOOLEAN                 NOT NULL DEFAULT FALSE,
    battery_v    REAL,
    harsh_brake  BOOLEAN                 NOT NULL DEFAULT FALSE,
    power_cut    BOOLEAN                 NOT NULL DEFAULT FALSE,
    is_backfill  BOOLEAN                 NOT NULL DEFAULT FALSE
);

SELECT create_hypertable('gps_telemetry', 'time', chunk_time_interval => INTERVAL '1 day', if_not_exists => TRUE);

CREATE INDEX IF NOT EXISTS idx_gps_trip_time    ON gps_telemetry(trip_id, time ASC) WHERE trip_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_gps_vehicle_time ON gps_telemetry(vehicle_id, time DESC);

CREATE TABLE IF NOT EXISTS audit_logs (
    id           BIGSERIAL   PRIMARY KEY,
    actor_id     INT         REFERENCES users(id),
    unit_id      INT         REFERENCES units(id),
    action       VARCHAR(60) NOT NULL,
    target_type  VARCHAR(40) NOT NULL,
    target_id    VARCHAR(50) NOT NULL,
    payload_json JSONB       NOT NULL DEFAULT '{}'::jsonb,
    prev_hash    CHAR(64)    NOT NULL,
    row_hash     CHAR(64)    NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- HAM TIEN ICH: AUDIT HASH SHA-256 & TINH QUANG DUONG GPS (PostGIS WGS84)
-- ============================================================================

CREATE OR REPLACE FUNCTION append_audit_log(
    p_actor_id INT,
    p_unit_id INT,
    p_action VARCHAR,
    p_target_type VARCHAR,
    p_target_id VARCHAR,
    p_payload JSONB DEFAULT '{}'::jsonb
) RETURNS BIGINT AS $$
DECLARE
    v_prev_hash CHAR(64);
    v_created   TIMESTAMPTZ := NOW();
    v_row_hash  CHAR(64);
    v_new_id    BIGINT;
BEGIN
    LOCK TABLE audit_logs IN EXCLUSIVE MODE;

    SELECT row_hash INTO v_prev_hash
    FROM audit_logs
    ORDER BY id DESC
    LIMIT 1;

    IF v_prev_hash IS NULL THEN
        v_prev_hash := repeat('0', 64);
    END IF;

    v_row_hash := encode(
        digest(
            v_prev_hash || '|' || COALESCE(p_actor_id::text, '') || '|' ||
            p_action || '|' || p_target_type || '|' || p_target_id || '|' ||
            p_payload::text || '|' || to_char(v_created AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
            'sha256'
        ),
        'hex'
    );

    INSERT INTO audit_logs(actor_id, unit_id, action, target_type, target_id, payload_json, prev_hash, row_hash, created_at)
    VALUES (p_actor_id, p_unit_id, p_action, p_target_type, p_target_id, p_payload, v_prev_hash, v_row_hash, v_created)
    RETURNING id INTO v_new_id;

    RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION verify_audit_chain()
RETURNS TABLE(is_valid BOOLEAN, broken_at_id BIGINT, detail TEXT) AS $$
DECLARE
    rec RECORD;
    expected_prev CHAR(64) := repeat('0', 64);
    recalc_hash CHAR(64);
BEGIN
    FOR rec IN SELECT * FROM audit_logs ORDER BY id ASC LOOP
        IF rec.prev_hash <> expected_prev THEN
            RETURN QUERY SELECT FALSE, rec.id, 'prev_hash khong khop dong truoc (nghi van xoa/chen dong)';
            RETURN;
        END IF;

        recalc_hash := encode(
            digest(
                rec.prev_hash || '|' || COALESCE(rec.actor_id::text, '') || '|' ||
                rec.action || '|' || rec.target_type || '|' || rec.target_id || '|' ||
                rec.payload_json::text || '|' || to_char(rec.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
                'sha256'
            ),
            'hex'
        );

        IF rec.row_hash <> recalc_hash THEN
            RETURN QUERY SELECT FALSE, rec.id, 'row_hash bi sai lech (nghi van sua du lieu truc tiep trong DB)';
            RETURN;
        END IF;

        expected_prev := rec.row_hash;
    END LOOP;

    RETURN QUERY SELECT TRUE, NULL::BIGINT, 'Toan bo chuoi Audit Log hop le 100%';
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION compute_trip_gps_km(p_trip_id INT)
RETURNS NUMERIC(8,2) AS $$
DECLARE
    v_km NUMERIC(8,2);
BEGIN
    SELECT COALESCE(
        ROUND((ST_Length(ST_MakeLine(geom::geometry ORDER BY time)::geography) / 1000.0)::numeric, 2),
        0
    )
    INTO v_km
    FROM gps_telemetry
    WHERE trip_id = p_trip_id
      AND hdop <= 3.0
      AND (acc_on = TRUE AND speed_kmh >= 2.0);

    RETURN v_km;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- DU LIEU MAU KHOI TAO (SEED DATA - MO HINH HOC VIEN T07)
-- ============================================================================

INSERT INTO units(code, name) VALUES
    ('BGD',     'Ban Giám đốc Học viện'),
    ('PHONG_7', 'Phòng 7 (Hậu cần - Quản lý phương tiện)'),
    ('KHOA_1',  'Khoa Chuyên môn 1'),
    ('KHOA_2',  'Khoa Chuyên môn 2')
ON CONFLICT (code) DO NOTHING;

INSERT INTO users(unit_id, username, password_hash, full_name, phone, role) VALUES
    (1, 'admin',        crypt('Admin@123', gen_salt('bf')), 'Quản trị hệ thống',       '0900000001', 'ADMIN'),
    (1, 'bangiamdoc',   crypt('Bgd@123',   gen_salt('bf')), 'Đại diện Ban Giám đốc',   '0900000002', 'DIRECTOR'),
    (2, 'lanhdaop7',    crypt('P7@123',    gen_salt('bf')), 'Lãnh đạo Phòng 7',        '0900000003', 'DEPT7_LEADER'),
    (2, 'chihuydoixe',  crypt('Dx@123',    gen_salt('bf')), 'Chỉ huy Đội xe',          '0900000004', 'FLEET_COMMANDER'),
    (3, 'lanhdaokhoa1', crypt('K1@123',    gen_salt('bf')), 'Lãnh đạo Khoa 1',         '0900000005', 'UNIT_LEADER'),
    (3, 'canbo1',       crypt('Cb@123',    gen_salt('bf')), 'Cán bộ đề xuất Khoa 1',   '0900000006', 'REQUESTER'),
    (2, 'laixe1',       crypt('Drv@123',   gen_salt('bf')), 'Phạm Văn Lái Xe 1',       '0900000007', 'DRIVER'),
    (2, 'laixe2',       crypt('Drv@123',   gen_salt('bf')), 'Hoàng Văn Lái Xe 2',      '0900000008', 'DRIVER')
ON CONFLICT (username) DO NOTHING;

INSERT INTO drivers(unit_id, user_id, full_name, license_no, license_class, license_expiry, status) VALUES
    (2, (SELECT id FROM users WHERE username='laixe1'), 'Phạm Văn Lái Xe 1',  'GPLX-001234', 'D',  '2029-12-31', 'AVAILABLE'),
    (2, (SELECT id FROM users WHERE username='laixe2'), 'Hoàng Văn Lái Xe 2', 'GPLX-005678', 'B2', '2028-06-30', 'AVAILABLE')
ON CONFLICT (license_no) DO NOTHING;

INSERT INTO vehicles(unit_id, plate_no, category, brand_model, seats, fuel_type, fuel_norm_l_100km, idle_norm_l_hour, current_odo_km, device_id, status, inspection_due_date, next_maint_odo_km) VALUES
    (2, '80A-012.34', 'SHARED',    'Hyundai Starex 9 chỗ', 9,  'DIESEL',      9.50, 1.20, 42500.0, 'DEV-80A01234', 'READY',       '2027-05-15', 45000.0),
    (2, '80A-056.78', 'SHARED',    'Toyota Vios 1.5',      4,  'GASOLINE_95', 7.50, 0.90, 31200.0, 'DEV-80A05678', 'READY',       '2027-08-20', 35000.0),
    (2, '80A-099.99', 'EXECUTIVE', 'Toyota Camry 2.5',     4,  'GASOLINE_95', 11.0, 1.30, 18900.0, 'DEV-80A09999', 'READY',       '2027-10-01', 20000.0),
    (2, '80A-044.55', 'SHARED',    'Ford Transit 16 chỗ',  16, 'DIESEL',      13.5, 1.80, 64800.0, 'DEV-80A04455', 'MAINTENANCE', '2027-03-10', 65000.0)
ON CONFLICT (plate_no) DO NOTHING;
