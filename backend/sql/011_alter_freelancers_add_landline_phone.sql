-- ============================================================
-- freelancers 테이블에 유선전화번호(landline_phone) 컬럼 추가
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 freelancers 테이블이 이미 생성되어 있어야 한다.
--
-- 001을 최신 버전으로 다시 실행해도 CREATE TABLE IF NOT EXISTS라 기존 테이블에는
-- 반영되지 않으므로, 이미 운영 중인 DB에는 이 스크립트로 컬럼을 추가한다.
-- (새로 DB를 만드는 경우엔 000_baseline_schema.sql에 이미 포함되어 있다.)
--
-- phone(휴대폰)과 별개로 사무실 등 유선전화번호를 보관한다. 신규 컬럼이라
-- 기존 데이터가 없으므로 CHECK 제약으로 숫자만 허용하도록 바로 보강한다.
-- 애플리케이션(Freelancer.updateProfile)에서도 저장 전 "-" 등 숫자가 아닌
-- 문자를 제거하지만, DB에 직접 INSERT/UPDATE가 발생하는 경우까지 대비한다.
--
-- 기존 phone 컬럼에는 이미 "-" 등을 포함한 데이터가 저장되어 있을 수 있어
-- 동일한 CHECK 제약을 소급 적용하지 않는다(마이그레이션 실패 위험). 신규/수정
-- 데이터는 애플리케이션 레벨 정규화로 숫자만 저장되며, 기존 데이터를 정리하려면
-- 별도로 `UPDATE freelancers SET phone = regexp_replace(phone, '[^0-9]', '', 'g');`
-- 를 검토 후 실행할 것.
-- ============================================================

ALTER TABLE freelancers
    ADD COLUMN IF NOT EXISTS landline_phone VARCHAR(20);

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'ck_freelancers_landline_phone_numeric'
    ) THEN
        ALTER TABLE freelancers
            ADD CONSTRAINT ck_freelancers_landline_phone_numeric
                CHECK (landline_phone IS NULL OR landline_phone ~ '^[0-9]+$');
    END IF;
END
$$;
