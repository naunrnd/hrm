-- ============================================================
-- freelancers 테이블에 FREELANCER_MASTER.xlsx 연동 컬럼 추가
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 freelancers 테이블이 이미 생성되어 있어야 한다.
--
-- 001을 최신 버전으로 다시 실행해도 CREATE TABLE IF NOT EXISTS라 기존 테이블에는
-- 반영되지 않으므로, 이미 운영 중인 DB에는 이 스크립트로 컬럼을 추가한다.
-- (새로 DB를 만드는 경우엔 001만 실행해도 아래 컬럼이 전부 포함되어 있다.)
--
-- 컬럼 매핑 (FREELANCER_MASTER 원본 컬럼 -> freelancers 컬럼):
--   FREELANCER_ID   -> external_id   (외부 소스 식별자. 우리 PK인 id와는 별개)
--   BIRTH_DATE      -> birth_date
--   GENDER          -> gender        (M/F)
--   KOSA_GRADE      -> kosa_grade    (초급/중급/고급/특급 - 내부 rating_grade와는 다른 값)
--   DESIRED_COST    -> desired_cost  (월 희망단가, 만원 단위 - daily_rate와 단위가 다름)
--   WORK_REGION     -> work_region
--   REMARK          -> remark
--
-- 다음 컬럼들은 기존 freelancers 컬럼과 개념이 중복되어 제외했다:
--   NAME, PHONE, AVAILABLE_DATE, CURRENT_STATUS, REG_DATE, MOD_DATE
-- ============================================================

ALTER TABLE freelancers
    ADD COLUMN IF NOT EXISTS external_id  VARCHAR(20),
    ADD COLUMN IF NOT EXISTS birth_date   DATE,
    ADD COLUMN IF NOT EXISTS gender       CHAR(1),
    ADD COLUMN IF NOT EXISTS kosa_grade   VARCHAR(10),
    ADD COLUMN IF NOT EXISTS desired_cost INTEGER,
    ADD COLUMN IF NOT EXISTS work_region  VARCHAR(50),
    ADD COLUMN IF NOT EXISTS remark       TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_freelancers_external_id'
    ) THEN
        ALTER TABLE freelancers ADD CONSTRAINT uq_freelancers_external_id UNIQUE (external_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancers_gender'
    ) THEN
        ALTER TABLE freelancers
            ADD CONSTRAINT ck_freelancers_gender CHECK (gender IS NULL OR gender IN ('M', 'F'));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancers_kosa_grade'
    ) THEN
        ALTER TABLE freelancers
            ADD CONSTRAINT ck_freelancers_kosa_grade
                CHECK (kosa_grade IS NULL OR kosa_grade IN ('초급', '중급', '고급', '특급'));
    END IF;
END
$$;
