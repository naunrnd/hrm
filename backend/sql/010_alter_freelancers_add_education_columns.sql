-- ============================================================
-- freelancers 테이블에 최종학위/이메일/협력사 컬럼 추가
-- + 프리랜서 학력 이력을 관리하는 freelancer_education 테이블 신설
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 freelancers 테이블이 이미
--       생성되어 있어야 한다.
--
-- 002를 최신 버전으로 다시 실행해도 CREATE TABLE IF NOT EXISTS라 기존 테이블에는
-- 반영되지 않으므로, 이미 운영 중인 DB에는 이 스크립트로 컬럼/테이블을 추가한다.
--
-- final_education / degree는 자유 텍스트가 아닌 제한된 값만 허용한다
-- (고졸/전문학사/학사/석사/박사). email/partner_company는 선택 입력이라
-- NOT NULL 제약을 걸지 않는다.
-- ============================================================

ALTER TABLE freelancers
    ADD COLUMN IF NOT EXISTS email            VARCHAR(100),
    ADD COLUMN IF NOT EXISTS final_education  VARCHAR(20),
    ADD COLUMN IF NOT EXISTS partner_company  VARCHAR(100);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancers_final_education'
    ) THEN
        ALTER TABLE freelancers
            ADD CONSTRAINT ck_freelancers_final_education
            CHECK (final_education IS NULL OR final_education IN ('고졸', '전문학사', '학사', '석사', '박사'));
    END IF;
END $$;

-- ------------------------------------------------------------
-- freelancer_education: 프리랜서 학력 이력
--   - 한 프리랜서가 여러 학력(예: 학사 + 석사)을 가질 수 있어 별도 테이블로 분리.
--   - freelancers.final_education은 대표 학력(최종학위) 요약값이고,
--     이 테이블은 학교/전공 등 상세 이력을 시간순으로 보관한다.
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

DROP TRIGGER IF EXISTS trg_freelancer_education_updated_at ON freelancer_education;
CREATE TRIGGER trg_freelancer_education_updated_at
    BEFORE UPDATE ON freelancer_education
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
