-- ============================================================
-- contracts.status에 APPLIED(지원) 값 추가
--
-- 대상: PostgreSQL 14+
--
-- 기존에는 FREELANCER 본인이 프로젝트에 지원할 때도 ADMIN이 계약을 먼저
-- 제안하는 것과 동일한 PROPOSED(제안) 상태로 저장되어, "누가 먼저 시작한
-- 계약인지"를 구분할 수 없었다. FREELANCER 본인 지원의 초기 상태를 별도의
-- APPLIED(지원) 값으로 저장하도록 애플리케이션을 수정했으므로, 이를 허용하도록
-- CHECK 제약을 갱신한다.
-- ============================================================

ALTER TABLE contracts DROP CONSTRAINT IF EXISTS ck_contracts_status;

ALTER TABLE contracts
    ADD CONSTRAINT ck_contracts_status
        CHECK (status IN ('APPLIED', 'PROPOSED', 'INTERVIEW', 'SIGNED', 'REJECTED'));
