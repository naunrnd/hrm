-- ============================================================
-- skills.category를 "일반적으로 분류하는" 더 상세한 카테고리 체계로
-- 재분류하고, freelancer_careers(경력사항의 언어/DBMS/툴/프레임워크/OS)
-- 및 freelancers.remark에 등장하지만 skills 테이블에 없는 기술을
-- 신규로 등록한다.
--
-- 대상: PostgreSQL 14+
-- 전제: 002_create_business_tables.sql / 000_baseline_schema.sql로
--       skills 테이블이, 015_create_freelancer_career_table.sql로
--       freelancer_careers 테이블이 이미 생성되어 있어야 한다.
--
-- 기존 category는 Backend/Frontend/Database/Mobile App/Streaming Platform/Etc
-- 6개 대분류만 사용했는데, freelancer_careers가 이미 language/dbms/tool/
-- frontend_framework/backend_framework/os 컬럼으로 기술을 세분화해 관리하고
-- 있어 이를 참고해 아래 카테고리 체계로 상세화한다.
--   언어, 프론트엔드 프레임워크, 백엔드 프레임워크, DBMS, OS, 모바일,
--   개발도구, WAS/미들웨어, 웹 UI 솔루션, 클라우드, 메시징/스트리밍, 기타
--
-- 신규 추가 기술은 freelancer_careers 전체 행(약 3,150건) + freelancers.remark
-- 전수 분석 결과, 표기가 흔들리는(대소문자/공백/버전 표기 등) 변형을 모두
-- 정규화해 합산했을 때 3건 이상 등장한 것만 선별했다(오타/일회성 잡음 제외).
-- ============================================================

-- ------------------------------------------------------------
-- 1) 기존 skills 재분류 (60건)
-- ------------------------------------------------------------

UPDATE skills SET category = '언어' WHERE name IN (
    'Java', 'TypeScript', 'JSP', 'C', 'C++', 'Python', 'ASP', 'VB', 'C#',
    'JavaScript', 'PHP', 'Kotlin', 'Swift', 'Objective-C', 'Pro*C',
    'PowerBuilder', 'Natural'
);

UPDATE skills SET category = '백엔드 프레임워크' WHERE name IN (
    'Spring Boot', 'Spring', 'JPA', 'BATCH', 'Servlet', 'Proframe',
    'Node.js', 'iBatis', 'MyBatis', 'Hibernate', 'Thymeleaf', 'Struts'
);

UPDATE skills SET category = '프론트엔드 프레임워크' WHERE name IN (
    'React', 'jQuery', 'Vue', 'Angular', 'CSS', 'Bootstrap'
);

UPDATE skills SET category = 'DBMS' WHERE name IN (
    'PostgreSQL', 'ORACLE', 'MariaDB', 'Redis', 'MySQL', 'MS-SQL', 'Tibero',
    'MongoDB', 'Informix', 'DB2'
);

UPDATE skills SET category = '모바일' WHERE name IN ('IOS/AOS','React Native');

UPDATE skills SET category = '메시징/스트리밍' WHERE name IN ('Kafka');

UPDATE skills SET category = '웹 UI 솔루션' WHERE name IN (
    'Miplatform', 'Xplatform', 'Websquare', 'Nexacro', 'IBSheet', 'TERA-STREAM'
);

UPDATE skills SET category = 'WAS/미들웨어' WHERE name IN ('CICS');

UPDATE skills SET category = '개발도구' WHERE name IN ('DataStage');

UPDATE skills SET category = '기타' WHERE name IN (
    'MFC', 'OpenCV', 'FFMPEG', 'REST API', 'Socket'
);

-- ------------------------------------------------------------
-- 2) skills 테이블에 없는 기술 신규 등록
-- ------------------------------------------------------------

INSERT INTO skills (name, category) VALUES
    ('SQL', '언어'),
    ('PL/SQL', '언어'),
    ('Delphi', '언어'),
    ('COBOL', '언어'),

    ('ASP.NET', '백엔드 프레임워크'),
    ('EJB', '백엔드 프레임워크'),
    ('전자정부프레임워크', '백엔드 프레임워크'),
    ('.NET', '백엔드 프레임워크'),
    ('Netty', '백엔드 프레임워크'),
    ('Vert.x', '백엔드 프레임워크'),

    ('Next.js', '프론트엔드 프레임워크'),
    ('Ext.js', '프론트엔드 프레임워크'),

    ('SQLite', 'DBMS'),
    ('Sybase', 'DBMS'),
    ('Cubrid', 'DBMS'),
    ('Altibase', 'DBMS'),

    ('Windows', 'OS'),
    ('Linux', 'OS'),
    ('Unix', 'OS'),
    ('AIX', 'OS'),
    ('Solaris', 'OS'),
    ('macOS', 'OS'),
    ('CentOS', 'OS'),
    ('RedHat', 'OS'),

    ('Android', '모바일'),
    ('iOS', '모바일'),

    ('Eclipse', '개발도구'),
    ('IntelliJ', '개발도구'),
    ('VSCode', '개발도구'),
    ('Visual Studio', '개발도구'),
    ('Git', '개발도구'),
    ('SVN', '개발도구'),
    ('Maven', '개발도구'),
    ('Gradle', '개발도구'),
    ('Jenkins', '개발도구'),
    ('Android Studio', '개발도구'),
    ('Docker', '개발도구'),
    ('GitHub', '개발도구'),
    ('GitLab', '개발도구'),
    ('DBeaver', '개발도구'),

    ('Tomcat', 'WAS/미들웨어'),
    ('JEUS', 'WAS/미들웨어'),
    ('WebLogic', 'WAS/미들웨어'),
    ('WebSphere', 'WAS/미들웨어'),
    ('JBoss', 'WAS/미들웨어'),
    ('Resin', 'WAS/미들웨어'),
    ('Tuxedo', 'WAS/미들웨어'),
    ('Nginx', 'WAS/미들웨어'),

    ('OZ Report', '웹 UI 솔루션'),
    ('Exbuilder', '웹 UI 솔루션'),
    ('BXM', '웹 UI 솔루션'),
    ('WiseGrid', '웹 UI 솔루션'),
    -- 쉬프트정보통신의 기업용 웹 리치 클라이언트(Rich Client) UI/UX 프레임워크.
    -- 원본 경력 데이터에는 Gauce/GAUCE/GAUS/가우스 등으로 표기가 흔들려 있었음.
    ('GAUCE', '웹 UI 솔루션'),

    ('AWS', '클라우드'),
    ('Azure', '클라우드')
ON CONFLICT (name) DO NOTHING;
