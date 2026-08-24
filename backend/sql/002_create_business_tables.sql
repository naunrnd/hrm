-- ============================================================
-- 나머지 업무 테이블 생성 스크립트 (skills, freelancer_skills, projects, contracts)
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql이 먼저 실행되어 users, freelancers,
--       set_updated_at() 함수가 존재해야 한다 (freelancer_skills가
--       freelancers를 참조하고, projects/contracts가 set_updated_at()
--       트리거 함수를 재사용함).
--
-- 001 + 002를 순서대로 실행하면 hrm_prd.md 3장의 엔티티 구조
-- (users / freelancers / skills / freelancer_skills / projects / contracts)
-- 전체 스키마가 완성된다. 컬럼은 com.hrm.rms 하위 JPA 엔티티와 1:1로 맞췄다.
-- ============================================================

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

DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
CREATE TRIGGER trg_projects_updated_at
    BEFORE UPDATE ON projects
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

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
    CONSTRAINT ck_contracts_status CHECK (status IN ('PROPOSED', 'INTERVIEW', 'SIGNED', 'REJECTED')),
    CONSTRAINT ck_contracts_settlement_status CHECK (settlement_status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED'))
);

CREATE INDEX IF NOT EXISTS idx_contracts_project_id ON contracts (project_id);
CREATE INDEX IF NOT EXISTS idx_contracts_freelancer_id ON contracts (freelancer_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts (status);

DROP TRIGGER IF EXISTS trg_contracts_updated_at ON contracts;
CREATE TRIGGER trg_contracts_updated_at
    BEFORE UPDATE ON contracts
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();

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
