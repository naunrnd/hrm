-- ============================================================
-- skills 테이블의 기술명을 freelancer_careers(기술스펙 컬럼) 및
-- freelancers.remark 자유서식 텍스트에서 찾아, 해당 프리랜서의
-- freelancer_skills에 아직 없다면 신규로 채워 넣는다.
--
-- 대상: PostgreSQL 14+
-- 전제: skills, freelancer_careers, freelancers, freelancer_skills 테이블이
--       이미 존재해야 한다.
--
-- 매칭: 대소문자 무시 부분일치 + 경계 검사. 원본 텍스트가
-- "Java/ Spring Boot/ JPA" 처럼 콤마/슬래시/괄호/공백/콜론으로 구분된
-- 자유서식이라, 해당 문자들을 구분자로 보고 앞뒤 경계를 확인한다
-- ('-'는 MS-SQL 등을 보존하기 위해 구분자에서 제외).
--
-- 경계를 정규식 단어경계(\m/\M)가 아니라 위 구분자 집합으로 직접 정의한 이유:
-- C++/C#/.NET 처럼 이름의 시작·끝이 기호인 경우 \m/\M은 깨진다(예: 'C'가
-- 'C++' 안에서 오매칭되거나 'C#'이 끝에서 매칭되지 않음). 아래 방식은
-- 실제 데이터에서 뽑은 까다로운 사례(C vs C++, C# vs "Vb6.0/ C#",
-- PL/SQL vs "Java/PL/SQL/Oracle", .NET vs "ASP.NET" 등)로 검증했다.
--
-- level은 원본에 숙련도가 명시된 경우가 드물어 일괄 'INTERMEDIATE'로,
-- experience_months는 근거가 모호해 NULL로 채운다. 신규 생성 건은
-- 검수 후 필요 시 수기 보정 권장.
--
-- etc_environment 컬럼은 "기종: HP" 처럼 장비/모델 정보가 섞여 있어
-- 기술스펙으로 보기 어려워 매칭 대상에서 제외했다.
--
-- 사전 검증(SELECT만, 실제 DB 기준): 전체 매칭 1,746건 중 149건은 이미
-- freelancer_skills에 존재, 신규 생성 예상 1,597건(116개 기술 중 111개가
-- 최소 1건 이상 매칭). 기술별 분포(Java/ORACLE/JSP/Spring/Linux 순 상위,
-- Azure/Kafka/macOS 등 1~2건)와 샘플 30건을 직접 확인해 이상 급증(오매칭
-- 의심) 없음을 확인했다.
-- ============================================================

WITH skill_pattern AS (
    SELECT
        id AS skill_id,
        '(^|[,/;|()\s:])' || regexp_replace(name, '([.^$|()\[\]{}*+?\\])', '\\\1', 'g') || '($|[,/;|()\s:])' AS pattern
    FROM skills
),
career_specs AS (
    SELECT freelancer_id, language AS spec_text FROM freelancer_careers WHERE language IS NOT NULL AND language <> ''
    UNION ALL
    SELECT freelancer_id, dbms FROM freelancer_careers WHERE dbms IS NOT NULL AND dbms <> ''
    UNION ALL
    SELECT freelancer_id, tool FROM freelancer_careers WHERE tool IS NOT NULL AND tool <> ''
    UNION ALL
    SELECT freelancer_id, frontend_framework FROM freelancer_careers WHERE frontend_framework IS NOT NULL AND frontend_framework <> ''
    UNION ALL
    SELECT freelancer_id, backend_framework FROM freelancer_careers WHERE backend_framework IS NOT NULL AND backend_framework <> ''
    UNION ALL
    SELECT freelancer_id, os FROM freelancer_careers WHERE os IS NOT NULL AND os <> ''
),
remark_specs AS (
    SELECT id AS freelancer_id, remark AS spec_text FROM freelancers WHERE remark IS NOT NULL AND remark <> ''
),
all_specs AS (
    SELECT * FROM career_specs
    UNION ALL
    SELECT * FROM remark_specs
),
matched AS (
    SELECT DISTINCT a.freelancer_id, p.skill_id
    FROM all_specs a
    JOIN skill_pattern p ON a.spec_text ~* p.pattern
)
INSERT INTO freelancer_skills (freelancer_id, skill_id, level, experience_months)
SELECT m.freelancer_id, m.skill_id, 'INTERMEDIATE', NULL
FROM matched m
WHERE EXISTS (SELECT 1 FROM freelancers f WHERE f.id = m.freelancer_id)
  AND NOT EXISTS (
      SELECT 1 FROM freelancer_skills fs
      WHERE fs.freelancer_id = m.freelancer_id AND fs.skill_id = m.skill_id
  );
