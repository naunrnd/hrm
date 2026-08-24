-- ============================================================
-- freelancer_evaluations 테이블 삭제 (freelancer_eval로 일원화)
--
-- 대상: PostgreSQL 14+
--
-- freelancer_evaluations(등급 + 코멘트 + 평가일)는 freelancer_eval
-- (평가 제목/평가자/기술·근태 점수/프로젝트 연결 + 코멘트)과 기능이 중복되고,
-- freelancer_eval이 상위 호환(프리랜서 연결·코멘트·이력 기록을 모두 포함하면서
-- 더 풍부한 정보를 제공)이므로 freelancer_evaluations를 폐기하고
-- freelancer_eval로 일원화한다.
--
-- 이 테이블에 이미 데이터가 있다면 삭제 전에 필요한 값을 freelancer_eval로
-- 직접 백업/이관할 것 (예: grade -> eval_title에 병기, comment ->
-- eval_comment, evaluated_at은 대응 컬럼이 없으므로 eval_comment 등에 기록).
-- ============================================================

DROP TRIGGER IF EXISTS trg_freelancer_evaluations_updated_at ON freelancer_evaluations;
DROP TABLE IF EXISTS freelancer_evaluations;
