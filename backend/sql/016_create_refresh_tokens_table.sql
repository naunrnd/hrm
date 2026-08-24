-- ============================================================
-- refresh token 저장 테이블(refresh_tokens) 신설
--
-- 대상: PostgreSQL 14+
-- 전제: 001_create_auth_tables.sql로 users 테이블이 이미 생성되어 있어야 한다.
--
-- access token(JWT) 만료 시간을 짧게(기본 30분, application.yml의 jwt.expiration)
-- 가져가는 대신, 사용자가 재로그인 없이 세션을 이어갈 수 있도록 refresh token을
-- 도입한다(POST /api/v1/auth/refresh). token_hash에는 원본 토큰의 SHA-256 해시만
-- 저장한다(RefreshTokenService 참고) - DB가 유출되어도 원본 토큰을 복원해 재사용할
-- 수 없다. 재발급(rotate) 시 기존 행은 revoked_at을 채워 폐기하고 새 행을 추가한다
-- (탈취된 토큰의 재사용을 막기 위함).
--
-- updated_at은 012_drop_updated_at_triggers.sql 이후 방침대로 DB 트리거 없이
-- JPA Auditing(BaseTimeEntity)만으로 갱신한다(별도 트리거 생성하지 않음).
-- ============================================================

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT       NOT NULL REFERENCES users (id),
    token_hash  VARCHAR(64)  NOT NULL,
    expires_at  TIMESTAMP(6) NOT NULL,
    revoked_at  TIMESTAMP(6),
    created_at  TIMESTAMP(6) NOT NULL DEFAULT now(),
    updated_at  TIMESTAMP(6) NOT NULL DEFAULT now(),
    CONSTRAINT uq_refresh_tokens_token_hash UNIQUE (token_hash)
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens (user_id);
