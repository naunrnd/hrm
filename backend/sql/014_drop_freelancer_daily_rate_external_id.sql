-- ============================================================
-- freelancers 테이블에서 daily_rate, external_id 컬럼 제거
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 freelancers 테이블이 이미 생성되어 있어야 한다.
--
-- daily_rate(일 단가)와 external_id(외부 소싱 마스터 연동 식별자)는 더 이상
-- 사용하지 않아 애플리케이션(Freelancer 엔티티/DTO/엑셀 업로드)에서 제거했다.
-- 이 스크립트로 DB 컬럼과 관련 제약(uq_freelancers_external_id)도 함께 제거한다.
-- (새로 DB를 만드는 경우엔 000_baseline_schema.sql에 이미 반영되어 있다.)
-- ============================================================

ALTER TABLE freelancers
    DROP CONSTRAINT IF EXISTS uq_freelancers_external_id;

ALTER TABLE freelancers
    DROP COLUMN IF EXISTS daily_rate,
    DROP COLUMN IF EXISTS external_id;
