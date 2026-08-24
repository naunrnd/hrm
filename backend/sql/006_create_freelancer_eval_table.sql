-- ============================================================
-- freelancer_eval: 프로젝트 투입/인터뷰 단위 프리랜서 평가 테이블
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql(freelancers), 002_create_business_tables.sql
--       (projects)가 먼저 실행되어 있어야 한다.
--
-- 원본 스펙(FREELANCER_EVAL)에는 freelancer_id 컬럼이 없었으나, "프리랜서
-- 테이블과 연결되도록" 요청에 따라 freelancer_id(FK, NOT NULL)를 추가했다.
-- 또한 "우리 회사에서 진행했던 프로젝트인 경우"에만 해당하는 평가를 구분하기
-- 위해 project_id(FK, NULL 허용)를 추가했다 - 인터뷰/서류전형 등 프로젝트에
-- 연결되지 않는 평가는 project_id가 NULL이다.
--
-- TECH_SCORE/ATTITUDE_SCORE는 원본 스펙상 "1점~5점 만점"이므로 CHECK 제약으로
-- 값 범위를 강제한다. EVALUATOR_ID는 원본 스펙에는 "PM/PL 사번"으로 기재되어
-- VARCHAR였으나, 실제로는 users 테이블에서 role=ADMIN인 관리자의 식별자이므로
-- users(id)를 참조하는 BIGINT FK로 반영한다(애플리케이션에서 role=ADMIN 검증).
-- ============================================================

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

-- CREATE TABLE IF NOT EXISTS는 테이블이 이미 있으면(예: Hibernate ddl-auto=update로
-- 먼저 생성된 경우) 본문의 CHECK 제약까지 통째로 건너뛰므로, 아래에서 별도로
-- 존재 여부를 확인해 idempotent하게 추가한다.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancer_eval_tech_score') THEN
        ALTER TABLE freelancer_eval
            ADD CONSTRAINT ck_freelancer_eval_tech_score CHECK (tech_score BETWEEN 1 AND 5);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancer_eval_attitude_score') THEN
        ALTER TABLE freelancer_eval
            ADD CONSTRAINT ck_freelancer_eval_attitude_score CHECK (attitude_score BETWEEN 1 AND 5);
    END IF;
END
$$;

CREATE INDEX IF NOT EXISTS idx_freelancer_eval_freelancer_id ON freelancer_eval (freelancer_id);
CREATE INDEX IF NOT EXISTS idx_freelancer_eval_project_id ON freelancer_eval (project_id);

DROP TRIGGER IF EXISTS trg_freelancer_eval_updated_at ON freelancer_eval;
CREATE TRIGGER trg_freelancer_eval_updated_at
    BEFORE UPDATE ON freelancer_eval
    FOR EACH ROW
    EXECUTE FUNCTION set_updated_at();
