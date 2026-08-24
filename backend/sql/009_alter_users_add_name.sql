-- ============================================================
-- users 테이블에 name 컬럼 추가
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 users, freelancers 테이블이
--       이미 생성되어 있어야 한다.
--
-- ADMIN은 freelancers 테이블에 연결된 프로필이 없어 이름을 저장할 곳이
-- 없었다. users.name을 추가해 ADMIN도 이름을 가질 수 있도록 하고,
-- FREELANCER 회원가입(POST /api/v1/auth/signup) 시에는 freelancers.name과
-- 동일한 값이 함께 저장되도록 애플리케이션 로직을 변경했다.
--
-- 기존 데이터 백필:
--   - FREELANCER이면서 freelancers 프로필이 연결되어 있으면 그 이름을 사용
--   - 그 외(ADMIN 등 freelancers 연결이 없는 계정)는 이메일의 '@' 앞부분을
--     임시 이름으로 사용 - 운영 반영 전에 실제 이름으로 교체할 것을 권장.
-- ============================================================

ALTER TABLE users ADD COLUMN IF NOT EXISTS name VARCHAR(50);

UPDATE users u
SET name = f.name
FROM freelancers f
WHERE f.user_id = u.id AND u.name IS NULL;

UPDATE users
SET name = split_part(email, '@', 1)
WHERE name IS NULL;

ALTER TABLE users ALTER COLUMN name SET NOT NULL;
