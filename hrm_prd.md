IT 프리랜서 인력관리 웹사이트 PRD

1. 프로젝트 개요 및 기술 스택

이 프로젝트는 IT 프리랜서의 프로필, 보유 기술, 경력, 프로젝트 매칭 상태 및 계약/정산 관리를
효율적으로 수행하기 위한 B2B/B2C 하이브리드 인력 관리 시스템(RMS)입니다.

분류         상세 사양                                비고
OS          Ubuntu 24.04.4 LTS                      개발 및 배포 환경 통일
Backend     Java OpenJDK 21 LTS / Spring Boot 4.0.x	가상 스레드 활성화, RESTful API
Build Tool  Gradle 8.x                              Kotlin DSL 또는 Groovy DSL 기반 빌드
Frontend    React 18.x                              TypeScript, Tailwind CSS, Axios, Context API
Database    PostgreSQL                              관계형 데이터 모델링, JSONB 활용(기술 스택 저장용)

2. 핵심 기능 요구사항 (Core Features)

a. 프리랜서 관리 (Talent Management)
   - 회원가입/로그인 (JWT 기반 인증, 프리랜서용/관리자용 권한 분리)
   - 이력서 및 포트폴리오 관리 (보유 기술, 경력 기간, 희망 단가, 가용 상태)

b. 프로젝트 관리 (Project Management)
   - 프로젝트 등록 (요구 기술, 예산, 기간, 필요 인원수)
   - 프로젝트 상태 변경 (모집중 -> 진행중 -> 종료)

c. 매칭 및 계약 (Matching & Contract)
   - 프리랜서 조건 검색 (기술 스택, 단가, 경력 기반 필터링)
   - 매칭 제안 및 계약 상태 추적 (제안 -> 인터뷰 -> 계약완료 -> 반려)

d. 대시보드 (Dashboard)
   - 관리자: 현재 가동률, 월별 정산 금액, 대기 중인 인터뷰 현황
   - 프리랜서: 지원 현황, 진행 중인 프로젝트, 정산 예정 금액

* 특이사항 : 프로젝트를 회사와 하지 않더라도 인력 Pool을 확보하기 위해 공유 받은 프리랜서 정보도 등록하여 관리  

3. 데이터베이스 엔티티 구조 (PostgreSQL)
   - users: 사용자 기본 정보 (이메일, 비밀번호, 역할[ADMIN, FREELANCER])
   - freelancers: 프리랜서 상세 프로필 (이름, 전화번호, 희망단가, 상태, 가용일자, 평가등급, 평가내용)
   - skills: 기술 스택 마스터 테이블 (Java, React, PostgreSQL 등)
   - freelancer_skills: 프리랜서와 기술 간의 다대다(N:M) 매칭 테이블
   - projects: 프로젝트 정보 (제목, 내용, 시작/종료일, 예산, 상태)
   - contracts: 계약 및 정산 정보 (프로젝트 ID, 프리랜서 ID, 계약 금액, 시작/종료일, 정산 상태)
   


