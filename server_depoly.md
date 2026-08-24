STS 5 및 로컬(Windows) 환경에서 개발 및 테스트를 마친 Frontend(React 18)와 Backend(Spring Boot 4)를 **Ubuntu 24.04 LTS 서버**에 배포하는 전체 과정을 가이드해 드립니다.

전체 흐름은 **[1. 로컬 빌드] ➔ [2. 서버 파일 전송] ➔ [3. 서버 인프라 구축] ➔ [4. 백엔드 서비스 등록] ➔ [5. Nginx 프록시 및 프론트 서빙 설정]** 순으로 진행됩니다.

---

### 1단계: 로컬(Windows)에서 배포용 파일 빌드하기

#### ① Backend (Spring Boot 4) 빌드

STS 5 내부 또는 Windows 터미널(cmd/PowerShell)을 열고 `backend` 프로젝트 루트 경로로 이동합니다.

```cmd
cd C:\path\to\your\backend
gradlew.bat clean bootJar

```

* **결과물:** `backend/build/libs/` 폴더 안에 실행 가능한 `*.jar` 파일(예: `backend-0.0.1-SNAPSHOT.jar`)이 생성됩니다.

#### ② Frontend (React 18) 빌드

VS Code 또는 Windows 터미널에서 `frontend` 프로젝트 루트 경로로 이동합니다.

```cmd
cd C:\path\to\your\frontend
npm run build

```

* **결과물:** `frontend/dist/` (Vite 사용 시) 또는 `frontend/build/` (Create React App 사용 시) 폴더에 `index.html`을 포함한 정적 빌드 파일들이 생성됩니다.

---

### 2단계: 우분투(Ubuntu 24.04) 서버 인프라 기본 설정

우분투 서버에 SSH로 접속하여 백엔드, 데이터베이스, 웹 서버를 설치 및 설정합니다.

#### ① 필요 패키지 설치 (OpenJDK 21, PostgreSQL, Nginx)

```bash
# 시스템 업데이트
sudo apt update && sudo apt upgrade -y

# Java 21 LTS 설치
sudo apt install openjdk-21-jdk -y

# PostgreSQL 설치
sudo apt install postgresql postgresql-contrib -y

# Nginx 설치
sudo apt install nginx -y

```

#### ② PostgreSQL 데이터베이스 및 계정 생성

```bash
# postgres 계정으로 접속하여 psql 실행
sudo -i -u postgres psql

```

`psql` 프롬프트에서 아래 SQL문을 실행합니다. (비밀번호 및 DB명은 본인 환경에 맞게 변경)

```sql
CREATE DATABASE mydb;
CREATE USER myuser WITH PASSWORD 'my_secure_password';
GRANT ALL PRIVILEGES ON DATABASE mydb TO myuser;
\q

```

---

### 3단계: 빌드된 파일 서버로 업로드 (SCP / SFTP 이용)

로컬 PC(Windows)의 터미널이나 FileZilla 같은 SFTP 툴을 사용하여 서버로 파일들을 전송합니다.

#### ① 서버 내 저장 디렉토리 생성 (Ubuntu 서버)

```bash
# 백엔드 JAR 저장 폴더
mkdir -p /home/ubuntu/app/backend

# 프론트엔드 정적 파일 저장 폴더
sudo mkdir -p /var/www/frontend
sudo chown -R $USER:$USER /var/www/frontend

```

#### ② 로컬(Windows)에서 서버로 파일 전송 (SCP 명령어 예시)

```cmd
# 1. 백엔드 JAR 전송
scp C:\path\to\backend\build\libs\backend-0.0.1-SNAPSHOT.jar ubuntu@<서버IP>:/home/ubuntu/app/backend/app.jar

# 2. 프론트엔드 빌드 폴더 내 전체 파일 전송 (dist 또는 build 폴더 내부 내용)
scp -r C:\path\to\frontend\dist\* ubuntu@<서버IP>:/var/www/frontend/

```

---

### 4단계: Spring Boot를 Ubuntu 서비스(systemd)로 등록

서버가 재부팅되거나 애플리케이션이 튕기더라도 자동으로 백그라운드에서 재시작되도록 systemd 서비스로 등록합니다.

#### ① 서비스 설정 파일 생성

```bash
sudo nano /etc/systemd/system/backend.service

```

#### ② 내용 작성

```ini
[Unit]
Description=Spring Boot Backend Application
After=syslog.target network.target postgresql.service

[Service]
User=ubuntu
# 운영 환경 프로파일 지정 (-D 옵션은 반드시 -jar 앞에 와야 적용됨)
Environment="DB_HOST=localhost"
Environment="DB_PORT=5432"
Environment="DB_NAME=mydb"
Environment="DB_USERNAME=myuser"
Environment="DB_PASSWORD=my_secure_password"
Environment="JWT_SECRET=<32바이트 이상의 운영용 비밀키>"
Environment="CORS_ALLOWED_ORIGINS=http://<서버IP 또는 도메인>"
ExecStart=/usr/bin/java -Dspring.profiles.active=prod -jar /home/ubuntu/app/backend/app.jar
SuccessExitStatus=143
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target

```

#### ③ 서비스 활성화 및 기동

```bash
sudo systemctl daemon-reload
sudo systemctl enable backend
sudo systemctl start backend

# 기동 상태 확인
sudo systemctl status backend

```

---

### 5단계: Nginx 리버스 프록시 및 웹 서버 설정

Nginx가 전면에서 사용자의 요청을 받아 정적 파일(React)을 반환하고, `/api`로 들어오는 요청은 백엔드(Spring Boot 8080 포트)로 전달하도록 설정합니다.

#### ① Nginx 설정 파일 수정

```bash
sudo nano /etc/nginx/sites-available/default

```

#### ② 설정 내용 작성

저장소에 포함된 `deploy/nginx.conf` 를 그대로 사용합니다 (로컬에서 `scp deploy/nginx.conf ubuntu@<서버IP>:/etc/nginx/sites-available/default` 로 전송해도 됩니다). 기존 `/etc/nginx/sites-available/default` 내용을 지우고 해당 파일 내용으로 교체하세요.

```nginx
server {
    listen 80;
    server_name _; # 도메인이 있다면 example.com 작성

    # 프리랜서/사용자 엑셀 일괄 업로드(bulk-upload, 최대 10MB)가 nginx 기본 업로드
    # 제한(1MB)에 막히지 않도록 넉넉히 설정한다.
    client_max_body_size 15M;

    # 1. React 정적 파일 서빙
    location / {
        root /var/www/frontend;
        index index.html index.htm;
        # React Router(SPA) 새로고침 시 404 방지 설정 (필수)
        try_files $uri $uri/ /index.html;
    }

    # 2. Spring Boot API 프록시 연동
    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 타임아웃 설정 (필요 시)
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}

```

#### ③ Nginx 설정 검사 및 재시작

```bash
# 설정 문법 검사
sudo nginx -t

# Nginx 재시작
sudo systemctl restart nginx

```

---

### 6단계: 방화벽(UFW) 설정 및 연동 확인

외부 접속을 위해 HTTP(80 포트)와 SSH(22 포트)를 열어줍니다.

```bash
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw enable

```

이제 웹 브라우저 주소창에 `http://<서버_공인_IP>`를 입력하여 접속을 테스트합니다.

---

### 👨‍💻 배포 시 꼭 체크해야 할 실무 포인트 (Troubleshooting)

1. **React API 호출 Base URL 설정 (해결됨)**
* `frontend/.env.production` 에 `VITE_API_BASE_URL=/api/v1` 이 설정되어 있어, `npm run build` 시 자동으로 상대 경로(`/api/v1`)로 빌드됩니다. 별도 조치 없이 1단계 그대로 빌드하면 됩니다.


2. **PostgreSQL 접속 정보 / 운영 프로파일 (`application-prod.yml`)**
* `backend/src/main/resources/application-prod.yml` 이 이미 저장소에 포함되어 있으며(ddl-auto: validate, show-sql: false 등 운영용 오버라이드), jar에 함께 빌드됩니다. DB 접속 정보·JWT 비밀키·CORS 허용 origin은 4단계 `backend.service`의 `Environment=` 값들로 주입되므로, 서버 환경에 맞게 그 값들만 수정하면 됩니다.


3. **로그 확인 명령어**
* 백엔드 실행 로그 확인: `sudo journalctl -u backend -f`
* Nginx 에러 로그 확인: `sudo tail -f /var/log/nginx/error.log`