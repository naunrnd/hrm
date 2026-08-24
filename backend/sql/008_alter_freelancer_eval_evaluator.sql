-- ============================================================
-- freelancer_eval.evaluator_id를 VARCHAR(사번) -> users(id) 참조 BIGINT로 변경
--
-- 대상: PostgreSQL 14+
-- 전제: 006_create_freelancer_eval_table.sql로 freelancer_eval 테이블이
--       이미 생성되어 있어야 한다.
--
-- evaluator_id는 원래 "PM/PL 사번" 문자열로 설계했으나, 실제로는 users
-- 테이블에서 role=ADMIN인 관리자를 가리키는 값이라는 요구사항에 맞춰 FK로
-- 변경한다. 기존 데이터에 숫자가 아닌 사번 문자열(예: EMP1001)이 남아있으면
-- BIGINT로 캐스팅할 수 없으므로, 먼저 유효한 관리자 user id로 백필한다.
--
-- 이미 BIGINT로 변경된 DB에서 다시 실행해도 안전하도록(idempotent) 컬럼의
-- 현재 자료형을 확인해 VARCHAR/TEXT일 때만 변환 작업을 수행한다.
-- ============================================================

DO $$
DECLARE
    current_type text;
BEGIN
    SELECT data_type INTO current_type
    FROM information_schema.columns
    WHERE table_name = 'freelancer_eval' AND column_name = 'evaluator_id';

    IF current_type IN ('character varying', 'text') THEN
        UPDATE freelancer_eval
        SET evaluator_id = (SELECT id::text FROM users WHERE role = 'ADMIN' ORDER BY id LIMIT 1)
        WHERE evaluator_id !~ '^[0-9]+$';

        ALTER TABLE freelancer_eval
            ALTER COLUMN evaluator_id TYPE BIGINT USING evaluator_id::bigint;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_freelancer_eval_evaluator') THEN
        ALTER TABLE freelancer_eval
            ADD CONSTRAINT fk_freelancer_eval_evaluator FOREIGN KEY (evaluator_id) REFERENCES users (id);
    END IF;
END
$$;
