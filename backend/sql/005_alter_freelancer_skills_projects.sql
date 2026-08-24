-- ============================================================
-- freelancer_skills / projects 테이블에 추가 컬럼 반영
--
-- 대상: PostgreSQL 14+
-- 전제: 002_create_business_tables.sql로 freelancer_skills, projects
--       테이블이 이미 생성되어 있어야 한다.
--
-- 002를 최신 버전으로 다시 실행해도 CREATE TABLE IF NOT EXISTS라 기존 테이블에는
-- 반영되지 않으므로, 이미 운영 중인 DB에는 이 스크립트로 컬럼을 추가한다.
-- (새로 DB를 만드는 경우엔 002만 실행해도 아래 컬럼이 전부 포함되어 있다.)
--
-- client_name / role은 NOT NULL인데 기존에 등록된 프로젝트 행이 있을 수 있으므로,
-- nullable로 컬럼을 추가한 뒤 미정 값으로 백필하고 나서 NOT NULL 제약을 건다.
-- 이미 값이 채워진 운영 데이터가 있다면 UPDATE 문의 '미정' 대신 실제 값으로
-- 먼저 백필할 것.
-- ============================================================

ALTER TABLE freelancer_skills
    ADD COLUMN IF NOT EXISTS experience_months INTEGER;

ALTER TABLE projects
    ADD COLUMN IF NOT EXISTS client_name   VARCHAR(50),
    ADD COLUMN IF NOT EXISTS industry_type VARCHAR(20),
    ADD COLUMN IF NOT EXISTS role          VARCHAR(30),
    ADD COLUMN IF NOT EXISTS main_task     TEXT;

UPDATE projects SET client_name = '미정' WHERE client_name IS NULL;
UPDATE projects SET role = '미정' WHERE role IS NULL;

ALTER TABLE projects
    ALTER COLUMN client_name SET NOT NULL,
    ALTER COLUMN role SET NOT NULL;
