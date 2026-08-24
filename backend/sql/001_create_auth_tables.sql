-- ============================================================
-- 로그인 / JWT 인증 기능을 위한 DB 테이블 설계 및 생성 스크립트
--
-- 대상: PostgreSQL 14+
-- 범위: users (인증 기준 테이블), freelancers (회원가입 시 자동 연결되는
--       프리랜서 프로필 테이블 - user_id FK로 인증과 직접 연결됨)
--
-- 참고: 개발 환경은 Hibernate ddl-auto=update로 스키마를 자동 생성하지만,
--       이 스크립트는 운영 배포/DBA 리뷰/수동 프로비저닝 시 사용하는
--       참조용 DDL이다. com.hrm.rms.user.User / com.hrm.rms.freelancer.Freelancer
--       엔티티와 컬럼을 1:1로 맞췄다.
--
-- 이어서 002_create_business_tables.sql까지 순서대로 실행하면
-- skills / freelancer_skills / projects / contracts를 포함한 전체 스키마가 완성된다.
-- ============================================================

-- ------------------------------------------------------------
-- 공통: updated_at 자동 갱신 트리거 함수
-- JPA @LastModifiedDate는 애플리케이션 경유 시에만 동작하므로,
-- DB에 직접 INSERT/UPDATE가 발생해도 일관성을 유지하기 위해 트리거로 보강한다.
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ------------------------------------------------------------
-- users: 인증/권한의 기준 테이블
--   - role: JWT 발급 시 클레임에 포함되어 인가(ADMIN/FREELANCER)에 사용됨
--   - password: BCrypt 해시만 저장 (평문 저장 금지)
--   - name: ADMIN은 freelancers 테이블에 연결된 프로필이 없어 이름을 저장할
--     곳이 없으므로 users에 직접 보관한다. FREELANCER 회원가입 시에는
--     freelancers.name과 동일한 값으로 함께 설정된다.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id         BIGSERIAL PRIMARY KEY,
    email      VARCHAR(100) NOT NULL,
    password   VARCHAR(255) NOT NULL,
    role       VARCHAR(20)  NOT NULL,
    name       VARCHAR(50)  NOT NULL,
    created_at TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT ck_users_role CHECK (role IN ('ADMIN', 'FREELANCER'))
);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- freelancers: 프리랜서 프로필
--   - user_id: FREELANCER 회원가입(POST /api/v1/auth/signup) 시 자동 생성되어
--     연결됨. 계약 없이 공유받은 인력 Pool(registration_type=POOL)은 user_id가
--     NULL일 수 있음(로그인 계정 없이 관리자가 등록).
--   - external_id ~ remark: 외부 소싱 마스터 파일(FREELANCER_MASTER.xlsx) 연동 컬럼.
--     NAME/PHONE/AVAILABLE_DATE/CURRENT_STATUS/REG_DATE/MOD_DATE는 기존 컬럼과
--     개념이 중복되어 제외했고, FREELANCER_ID는 우리 PK(id)와 별개로 외부 소스와의
--     재대사(reconciliation)를 위해 external_id로 보관한다. DESIRED_COST(월/만원
--     단위)는 daily_rate(일 단가)와 단위·주기가 달라 병합하지 않고 별도 보존한다.
--   - final_education: 대표 학력(최종학위) 요약값. 학교/전공 등 상세 이력은
--     별도 freelancer_education 테이블(010 스크립트)에서 여러 건 관리한다.
--   - email/partner_company: 프리랜서 연락 이메일(로그인 계정 이메일과는 별개로
--     보관 가능), 소속/제휴 협력사명.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS freelancers (
    id                 BIGSERIAL PRIMARY KEY,
    user_id            BIGINT REFERENCES users (id),
    name               VARCHAR(50)  NOT NULL,
    phone              VARCHAR(20),
    daily_rate         NUMERIC(12, 2),
    status             VARCHAR(20)  NOT NULL,
    available_date     DATE,
    rating_grade       VARCHAR(10),
    rating_comment     TEXT,
    registration_type  VARCHAR(20)  NOT NULL,
    external_id        VARCHAR(20),
    birth_date         DATE,
    gender             CHAR(1),
    kosa_grade         VARCHAR(10),
    desired_cost       INTEGER,
    work_region        VARCHAR(50),
    remark             TEXT,
    email              VARCHAR(100),
    final_education    VARCHAR(20),
    partner_company    VARCHAR(100),
    created_at         TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT uq_freelancers_user_id UNIQUE (user_id),
    CONSTRAINT uq_freelancers_external_id UNIQUE (external_id),
    CONSTRAINT ck_freelancers_status CHECK (status IN ('AVAILABLE', 'WORKING', 'RESTING')),
    CONSTRAINT ck_freelancers_registration_type CHECK (registration_type IN ('MEMBER', 'POOL')),
    CONSTRAINT ck_freelancers_gender CHECK (gender IS NULL OR gender IN ('M', 'F')),
    CONSTRAINT ck_freelancers_kosa_grade CHECK (kosa_grade IS NULL OR kosa_grade IN ('초급', '중급', '고급', '특급')),
    CONSTRAINT ck_freelancers_final_education CHECK (final_education IS NULL OR final_education IN ('고졸', '전문학사', '학사', '석사', '박사'))
);

CREATE INDEX IF NOT EXISTS idx_freelancers_status ON freelancers (status);

DROP TRIGGER IF EXISTS trg_freelancers_updated_at ON freelancers;
CREATE TRIGGER trg_freelancers_updated_at
    BEFORE UPDATE ON freelancers
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

-- ------------------------------------------------------------
-- 최초 관리자 계정 시딩 (예시)
--
-- POST /api/v1/auth/signup은 보안상 FREELANCER role만 생성 가능하도록
-- 제한되어 있다. 따라서 최초 ADMIN 계정은 아래처럼 DB에 직접 생성해야 한다.
-- password 값은 BCrypt 해시로 교체할 것 (평문 금지).
--   예) Spring 쪽에서 임시로 해시 생성:
--       new BCryptPasswordEncoder().encode("원하는비밀번호")
-- ------------------------------------------------------------
-- INSERT INTO users (email, password, role, name)
-- VALUES ('admin@hrm.local', '$2a$10$REPLACE_WITH_BCRYPT_HASH', 'ADMIN', '관리자');
