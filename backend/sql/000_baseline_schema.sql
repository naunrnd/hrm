-- ============================================================
-- 신규(빈) DB용 전체 스키마 일괄 생성 스크립트 (baseline)
--
-- 대상: PostgreSQL 14+
-- 전제: 테이블이 하나도 없는 완전히 빈 데이터베이스
--
-- 이 스크립트는 001_create_auth_tables.sql ~ 014_drop_freelancer_daily_rate_external_id.sql
-- 까지 순서대로 실행했을 때 도달하는 "현재 운영 중인 실제 DB 스키마"를 하나로 합친 것으로,
-- 처음부터 새로 설치하는 환경에서 단 한 번에(001~014를 순서대로 실행할 필요 없이) 동일한
-- 결과를 만든다.
--
-- 기존에 이미 001~014가 적용된 DB에는 실행할 필요가 없다(오히려 불필요).
-- 앞으로 스키마가 바뀌면 이 파일도 함께 갱신하거나, 신규 alter 스크립트를
-- 이어서 추가하고 이 baseline은 그 시점 기준으로 다시 정리할 것.
--
-- 테이블 생성 순서는 FK 의존관계를 따른다:
--   users -> freelancers -> skills -> freelancer_skills
--         -> projects -> contracts
--         -> freelancer_eval -> freelancer_education
-- ============================================================

-- ------------------------------------------------------------
-- updated_at 갱신: DB 트리거가 아닌 JPA Auditing(@EnableJpaAuditing +
-- BaseTimeEntity의 @LastModifiedDate)이 애플리케이션 계층에서 전담한다.
-- 모든 쓰기 경로가 JPA 엔티티를 경유하므로(네이티브/벌크 쿼리 없음)
-- 별도 DB 트리거가 필요 없다.
-- ------------------------------------------------------------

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

-- ------------------------------------------------------------
-- freelancers: 프리랜서 프로필
--   - user_id: FREELANCER 회원가입(POST /api/v1/auth/signup) 시 자동 생성되어
--     연결됨. 계약 없이 공유받은 인력 Pool(registration_type=POOL)은 user_id가
--     NULL일 수 있음(로그인 계정 없이 관리자가 등록).
--   - birth_date ~ remark: 외부 소싱 마스터 파일(FREELANCER_MASTER.xlsx) 연동 컬럼.
--     DESIRED_COST(월/만원 단위)를 보관한다.
--   - final_education: 대표 학력(최종학위) 요약값. 학교/전공 등 상세 이력은
--     별도 freelancer_education 테이블에서 여러 건 관리한다.
--   - email/partner_company: 프리랜서 연락 이메일(로그인 계정 이메일과는 별개로
--     보관 가능), 소속/제휴 협력사명.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS freelancers (
    id                 BIGSERIAL PRIMARY KEY,
    user_id            BIGINT REFERENCES users (id),
    name               VARCHAR(50)  NOT NULL,
    phone              VARCHAR(20),
    landline_phone     VARCHAR(20),
    status             VARCHAR(20)  NOT NULL,
    available_date     DATE,
    rating_grade       VARCHAR(10),
    rating_comment     TEXT,
    registration_type  VARCHAR(20)  NOT NULL,
    birth_date         DATE,
    gender             VARCHAR(1),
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
    CONSTRAINT ck_freelancers_status CHECK (status IN ('AVAILABLE', 'WORKING', 'RESTING')),
    CONSTRAINT ck_freelancers_registration_type CHECK (registration_type IN ('MEMBER', 'POOL')),
    CONSTRAINT ck_freelancers_gender CHECK (gender IS NULL OR gender IN ('M', 'F')),
    CONSTRAINT ck_freelancers_kosa_grade CHECK (kosa_grade IS NULL OR kosa_grade IN ('초급', '중급', '고급', '특급')),
    CONSTRAINT ck_freelancers_final_education CHECK (final_education IS NULL OR final_education IN ('고졸', '전문학사', '학사', '석사', '박사')),
    CONSTRAINT ck_freelancers_landline_phone_numeric CHECK (landline_phone IS NULL OR landline_phone ~ '^[0-9]+$')
);

CREATE INDEX IF NOT EXISTS idx_freelancers_status ON freelancers (status);

-- ------------------------------------------------------------
-- skills: 기술 스택 마스터 테이블 (Java, React, PostgreSQL 등)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS skills (
    id       BIGSERIAL PRIMARY KEY,
    name     VARCHAR(50) NOT NULL,
    category VARCHAR(50),
    CONSTRAINT uq_skills_name UNIQUE (name)
);

-- ------------------------------------------------------------
-- freelancer_skills: 프리랜서-기술 다대다(N:M) 매핑
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS freelancer_skills (
    id                 BIGSERIAL PRIMARY KEY,
    freelancer_id      BIGINT      NOT NULL REFERENCES freelancers (id),
    skill_id           BIGINT      NOT NULL REFERENCES skills (id),
    level              VARCHAR(20) NOT NULL,
    -- 해당 기술 경력(월 단위). 예: 36 = 3년
    experience_months  INTEGER,
    CONSTRAINT uq_freelancer_skills_freelancer_skill UNIQUE (freelancer_id, skill_id),
    CONSTRAINT ck_freelancer_skills_level CHECK (level IN ('BEGINNER', 'INTERMEDIATE', 'ADVANCED'))
);

CREATE INDEX IF NOT EXISTS idx_freelancer_skills_skill_id ON freelancer_skills (skill_id);

-- ------------------------------------------------------------
-- projects: 프로젝트 정보
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS projects (
    id                 BIGSERIAL PRIMARY KEY,
    title              VARCHAR(200) NOT NULL,
    description        TEXT,
    start_date         DATE,
    end_date           DATE,
    budget             NUMERIC(14, 2),
    required_headcount INTEGER,
    status             VARCHAR(20)  NOT NULL,
    -- 발주처/고객사. 예: LG CNS, 삼성SDS, OO카드
    client_name        VARCHAR(50)  NOT NULL,
    -- 산업군 분류. 예: 금융, 공공, 제조, 유통
    industry_type      VARCHAR(20),
    -- 수행 역할. 예: 개발자, PL, AA, TA, PM
    role               VARCHAR(30)  NOT NULL,
    main_task          TEXT,
    created_at         TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT ck_projects_status CHECK (status IN ('RECRUITING', 'IN_PROGRESS', 'COMPLETED'))
);

CREATE INDEX IF NOT EXISTS idx_projects_status ON projects (status);

-- ------------------------------------------------------------
-- contracts: 계약 및 정산 정보
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contracts (
    id                BIGSERIAL PRIMARY KEY,
    project_id        BIGINT       NOT NULL REFERENCES projects (id),
    freelancer_id     BIGINT       NOT NULL REFERENCES freelancers (id),
    total_amount      NUMERIC(14, 2) NOT NULL,
    start_date        DATE,
    end_date          DATE,
    status            VARCHAR(20)  NOT NULL,
    settlement_status VARCHAR(20)  NOT NULL,
    created_at        TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT ck_contracts_status CHECK (status IN ('APPLIED', 'PROPOSED', 'INTERVIEW', 'SIGNED', 'REJECTED')),
    CONSTRAINT ck_contracts_settlement_status CHECK (settlement_status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED'))
);

CREATE INDEX IF NOT EXISTS idx_contracts_project_id ON contracts (project_id);
CREATE INDEX IF NOT EXISTS idx_contracts_freelancer_id ON contracts (freelancer_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts (status);

-- ------------------------------------------------------------
-- freelancer_eval: 프로젝트 투입/인터뷰 단위 프리랜서 평가 이력
--   - freelancer_id(FK, NOT NULL): 평가 대상 프리랜서
--   - project_id(FK, NULL 허용): 우리 회사에서 진행한 프로젝트에 결부된 평가만
--     연결. 인터뷰/서류전형 등 프로젝트에 연결되지 않는 평가는 NULL.
--   - evaluator_id(FK, NOT NULL): 평가자. users 테이블에서 role=ADMIN인
--     관리자를 가리킨다(애플리케이션에서 role=ADMIN 검증).
--   - tech_score/attitude_score: 1점~5점 만점.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS freelancer_eval (
    id              BIGSERIAL PRIMARY KEY,
    freelancer_id   BIGINT       NOT NULL REFERENCES freelancers (id),
    project_id      BIGINT       REFERENCES projects (id),
    eval_title      VARCHAR(100) NOT NULL,
    evaluator_id    BIGINT       NOT NULL REFERENCES users (id),
    tech_score      INTEGER      NOT NULL,
    attitude_score  INTEGER      NOT NULL,
    eval_comment    TEXT,
    created_at      TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT ck_freelancer_eval_tech_score CHECK (tech_score BETWEEN 1 AND 5),
    CONSTRAINT ck_freelancer_eval_attitude_score CHECK (attitude_score BETWEEN 1 AND 5)
);

CREATE INDEX IF NOT EXISTS idx_freelancer_eval_freelancer_id ON freelancer_eval (freelancer_id);
CREATE INDEX IF NOT EXISTS idx_freelancer_eval_project_id ON freelancer_eval (project_id);

-- ------------------------------------------------------------
-- freelancer_education: 프리랜서 학력 이력 (여러 건 관리 가능)
--   - freelancers.final_education은 대표 학력 요약값이고, 이 테이블은 학교/
--     전공/졸업일 등 상세 이력을 시간순으로 여러 건 보관한다(예: 학사 -> 석사).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS freelancer_education (
    id              BIGSERIAL PRIMARY KEY,
    freelancer_id   BIGINT NOT NULL REFERENCES freelancers (id),
    school_name     VARCHAR(100) NOT NULL,
    major           VARCHAR(100),
    degree          VARCHAR(20)  NOT NULL,
    graduation_date DATE,
    remark          TEXT,
    created_at      TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT ck_freelancer_education_degree CHECK (degree IN ('고졸', '전문학사', '학사', '석사', '박사'))
);

CREATE INDEX IF NOT EXISTS idx_freelancer_education_freelancer_id ON freelancer_education (freelancer_id);

-- ------------------------------------------------------------
-- skills 마스터 데이터 시드 예시 (선택)
-- ------------------------------------------------------------
-- INSERT INTO skills (name, category) VALUES
--     ('Java', 'Backend'),
--     ('Spring Boot', 'Backend'),
--     ('React', 'Frontend'),
--     ('TypeScript', 'Frontend'),
--     ('PostgreSQL', 'Database')
-- ON CONFLICT (name) DO NOTHING;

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
