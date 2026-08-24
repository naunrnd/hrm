-- ============================================================
-- updated_at 자동 갱신용 DB 트리거/함수 제거
--
-- 대상: PostgreSQL 14+
--
-- 001~010에서 users/freelancers/projects/contracts/freelancer_eval/
-- freelancer_education 테이블에 걸어둔 trg_*_updated_at 트리거와
-- set_updated_at() 함수를 제거한다.
--
-- 이 트리거들은 JPA Auditing(RmsApplication의 @EnableJpaAuditing +
-- BaseTimeEntity의 @CreatedDate/@LastModifiedDate)이 이미 담당하고 있는
-- updated_at 갱신 로직을 DB 레벨에서 한 번 더 중복 수행하고 있었다.
-- 이 프로젝트의 모든 쓰기 경로는 JPA 엔티티를 경유하며(네이티브/벌크 쿼리
-- 없음) DB에 직접 INSERT/UPDATE를 발생시키는 별도 배치/외부 연동이 없으므로,
-- "언제 updated_at이 갱신되는가"에 대한 로직을 애플리케이션 한 곳으로
-- 일원화하기 위해 DB 트리거를 제거한다.
-- ============================================================

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
DROP TRIGGER IF EXISTS trg_freelancers_updated_at ON freelancers;
DROP TRIGGER IF EXISTS trg_projects_updated_at ON projects;
DROP TRIGGER IF EXISTS trg_contracts_updated_at ON contracts;
DROP TRIGGER IF EXISTS trg_freelancer_eval_updated_at ON freelancer_eval;
DROP TRIGGER IF EXISTS trg_freelancer_education_updated_at ON freelancer_education;

DROP FUNCTION IF EXISTS set_updated_at();
