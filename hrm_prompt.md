프롬프트 [1/3] : 백엔드 초기 설정 및 엔티티 생성
Act as a 20+ years experienced Senior Java Full-Stack Architect.
We are building a "Freelancer Management System (RMS)" on Ubuntu 24.04.4 LTS.

Tech Stack:
- Java OpenJDK 21 LTS (Enable Virtual Threads)
- Spring Boot 4.0.x
- Gradle 8.x
- PostgreSQL

Task 1: Generate a build.gradle file and application.yml configured for PostgreSQL connection and Spring Boot 4.0.x standard settings. Ensure spring.threads.virtual.enabled=true is set.

Task 2: Create the JPA Entity classes and Spring Data JPA Repositories based on this requirements:
1. User (id, email, password, role [ADMIN, FREELANCER])
2. Freelancer (id, user_id, name, phone, daily_rate, status [AVAILABLE, WORKING, RESTING], available_date)
3. Skill (id, name, category)
4. FreelancerSkill (id, freelancer_id, skill_id, level [BEGINNER, INTERMEDIATE, ADVANCED])
5. Project (id, title, description, start_date, end_date, budget, status [RECRUITING, IN_PROGRESS, COMPLETED])
6. Contract (id, project_id, freelancer_id, total_amount, status [PROPOSED, INTERVIEW, SIGNED, REJECTED])

Please provide clean, production-ready code with proper Jakarta persistence annotations, and use Java 21 Records for DTOs.

프롬프트 [2/3] : 백엔드 핵심 비즈니스 로직 구현
Based on the JPA Entities generated previously, let's implement the core Service and Controller layers.

Please generate the following REST APIs:
1. Freelancer Search API: GET /api/v1/freelancers
   - Must support filtering by multiple skill ids, min/max daily_rate, and status.
   - Implement optimized JPQL or Specification to avoid N+1 query problems.
2. Project Matching & Contract API: POST /api/v1/contracts
   - Request body: project_id, freelancer_id, total_amount.
   - When a contract is SIGNED, the Freelancer's status should automatically update to 'WORKING'.

Requirements:
- Follow standard Spring Boot 4.0 RESTful API design guidelines.
- Use Constructor Injection for dependencies.
- Implement Global Exception Handling (@RestControllerAdvice) for ResourceNotFoundException and IllegalStateException.
- Use Java 21 functional programming and Virtual Threads friendly non-blocking-like approach where applicable.

프롬프트 [3/3] : 프리랜서/관리자용 React 18 프론트엔드 구현
Now, let's build the Frontend layer using React 18.x and Tailwind CSS.
The app should connect to our Spring Boot 4.0 backend APIs (/api/v1/...).

Please create the following components and view structures:
1. Dashboard View (Admin Mode):
   - High-level metrics grid: Total Freelancers, Active Projects, Utilization Rate (%).
   - A scannable list of "Recent Contract Proposals" with status badges.
2. Freelancer Directory View:
   - A split layout: Left side has search filters (Skills checkboxes, Daily rate slider), Right side has a clean card grid displaying Freelancer profiles (Name, Skills tags, Daily rate, Status badge).
3. Axios API Service module:
   - Setup a clean axios instance configuration with base URL.

Requirements:
- Use functional components with React Hooks (useState, useEffect, useMemo).
- Use Tailwind CSS for responsive and modern UI layout (Do not use heavy external UI libraries like Material UI, keep it clean with pure Tailwind).
- Ensure smooth state transitions and loading states.