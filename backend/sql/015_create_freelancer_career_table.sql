-- ============================================================
-- 프리랜서의 당사 외부 프로젝트 수행 경력을 관리하는
-- freelancer_careers 테이블 신설
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 freelancers 테이블이 이미
--       생성되어 있어야 한다.
--
-- projects/contracts 테이블은 "당사가 발주·계약을 관리하는 프로젝트"만
-- 담는다. 이 테이블은 프리랜서가 당사 프로젝트 참여 이전/별도로 수행한
-- 외부 경력(이력서상 경력사항)을 시간순으로 보관하기 위한 것으로,
-- projects/contracts와는 무관하게 freelancer_id만 참조한다.
--
-- updated_at은 012_drop_updated_at_triggers.sql 이후 방침대로 DB 트리거 없이
-- JPA Auditing(BaseTimeEntity)만으로 갱신한다(별도 트리거 생성하지 않음).
-- ============================================================

CREATE TABLE IF NOT EXISTS freelancer_careers (
    id                  BIGSERIAL PRIMARY KEY,
    freelancer_id       BIGINT       NOT NULL REFERENCES freelancers (id),
    project_name        VARCHAR(200) NOT NULL,
    start_date          DATE         NOT NULL,
    end_date            DATE,
    -- 고객사(발주처). 예: 삼성SDS, OO은행
    client_name         VARCHAR(100),
    -- 근무회사. 프리랜서가 소속되어 근무한 회사(파트너사/도급사 등)
    work_company        VARCHAR(100),
    -- 수행 역할. 예: 개발자, PL, AA, TA, PM
    role                VARCHAR(100),
    -- 산업군 분류. 예: 금융, 공공, 제조, 유통
    industry_type       VARCHAR(50),
    main_task           TEXT,
    language            VARCHAR(200),
    dbms                VARCHAR(200),
    tool                VARCHAR(200),
    frontend_framework  VARCHAR(200),
    backend_framework   VARCHAR(200),
    os                  VARCHAR(200),
    etc_environment     TEXT,
    created_at          TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP(6) NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_freelancer_careers_freelancer_id ON freelancer_careers (freelancer_id);
