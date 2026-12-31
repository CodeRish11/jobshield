# 🛡️ JobShield — Fake Job & Internship Scam Detector

Students in India receive fake job offers on WhatsApp, Telegram and Instagram:
*"Guaranteed job, no interview, pay ₹2,000 training fee."* Many pay and lose money.

**JobShield** lets a student paste any job message and instantly get a
**scam risk score (0–100) with clear reasons**, search previously reported
scams, and report new scams to protect other students.
**Live demo:** https://jobshield-ivory.vercel.app
(first check may take ~1 minute while the free backend wakes up)
## Screenshots
![home](docs/screenshots/home.jpg)
![high](docs/screenshots/high-risk.jpg)
![low](docs/screenshots/low-risk.jpg)
## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, React.js (Vite), Axios |
| Backend | Java 17, Spring Boot 3, Spring Web (REST APIs) |
| Database | MySQL 8, Spring Data JPA + Hibernate |
| Validation | Jakarta Bean Validation |
| Testing | JUnit 5 |
| Tools | Maven, Git, GitHub, Postman, VS Code, IntelliJ IDEA |

## How it works

```
React form ──Axios──▶ Spring Boot REST API ──▶ ScoringService (rules engine)
                                                      │
                                              MySQL (checks + reports)
                                                      │
React result card ◀── risk score + reasons ───────────┘
```

### Scoring engine (weighted rules)

| Red flag | Points |
|---|---:|
| Asks for money (fee / deposit) | +35 |
| Asks for OTP / bank / Aadhaar details | +30 |
| Personal email (Gmail/Yahoo) instead of company domain | +20 |
| Email domain does not match company website domain | +20 |
| Shortened / IP-address link hiding the real website | +15 |
| Payment asked on a personal UPI ID | +20 |
| Phone/email already reported by other students | +20 |
| "Guaranteed job" / no interview | +15 |
| Unrealistic fresher salary (≥ ₹1,00,000/month) | +15 |
| Urgency / pressure ("today only", "pay now") | +10 |
| WhatsApp-only contact, no website | +10 |
| Telegram-only contact, no website | +10 |
| Company name missing | +5 |

Score is capped at 100. **0–30 LOW · 31–60 MEDIUM · 61–100 HIGH.**
Every point comes with a human-readable reason, and the UI shows a
disclaimer that the score is a risk indicator, not final proof.

### Privacy & safety design

- Public reports mask phone (`98765*****`) and email (`hr***@gmail.com`).
- New reports stay `PENDING` until admin approval, preventing fake reports
  from going public directly.
- The app never asks for or stores Aadhaar, bank or OTP details.
- Database password is read from environment variables, not hard-coded.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/checks` | Check a job offer, returns score + reasons |
| POST | `/api/reports` | Report a scam (status = PENDING) |
| GET | `/api/reports/search?q=company` | Search approved reports |
| GET | `/api/health` | Deployment health check |
| POST | `/api/reports/{id}/approve` | Admin approves a report (`X-Admin-Key` header required) |
| GET | `/api/stats` | Dashboard counts |

Example request:

```bash
curl -X POST http://localhost:8080/api/checks \
  -H "Content-Type: application/json" \
  -d '{"companyName":"ABC Solutions",
       "message":"Guaranteed job, no interview. Pay Rs 2000 training fee today only.",
       "contactEmail":"hr.abc@gmail.com"}'
```
## Prerequisites

- Java 17 or higher
- Maven
- Node.js and npm
- Git

Clone the project:

```bash
git clone https://github.com/CodeRish11/jobshield.git
cd jobshield
```
## Run locally

### Option A — quick demo (no MySQL needed)

```bash
# Terminal 1: backend with in-memory H2 database
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=demo

# Terminal 2: frontend
cd frontend
npm install
npm run dev
```

Open http://localhost:5173
Backend health check: http://localhost:8080/api/health

Run backend tests:

```bash
cd backend
mvn test
```

### Option B — with MySQL

1. Create the database (or let the app create it) and set credentials:

```bash
export DB_USERNAME=root
export DB_PASSWORD=your_mysql_password
```

Or run the **full stack in Docker** (MySQL + backend + frontend):

```bash
docker compose up --build
# Frontend http://localhost:5173 · Backend http://localhost:8080/api/health
```

2. Start backend and frontend as above (without the demo profile).

Hibernate (`ddl-auto=update`) creates the `scam_checks` and `scam_reports`
tables automatically from the Entity classes.

## Tests

```bash
cd backend
mvn test
```

JUnit tests cover the scoring engine: fake offer → HIGH, genuine offer → LOW,
already-reported contact adds points, score never exceeds 100.

## Project structure

```
jobshield/
├── frontend/                 React + Vite
│   └── src/
│       ├── App.jsx           UI: check form, result, search, report
│       ├── styles.css        plain CSS
│       └── services/         api.js (Axios), localScoring.js (demo fallback)
├── backend/                  Spring Boot
│   └── src/main/java/com/jobshield/
│       ├── controller/       REST APIs
│       ├── service/          ScoringService + business logic
│       ├── repository/       Spring Data JPA interfaces
│       ├── entity/           ScamCheck, ScamReport (MySQL tables)
│       ├── dto/              request/response objects + masking
│       └── config/           CORS, global exception handling
└── docs/
    └── DEPLOYMENT.md         Vercel + Render + cloud MySQL steps
```

## Deployment

Frontend on Vercel, backend Docker container on Render, cloud MySQL
(Aiven/Railway). Step-by-step guide: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
GitHub Actions CI (`.github/workflows/ci.yml`) runs backend tests and the
frontend build on every push.

## Future scope

- Login with Spring Security + JWT, personal check history
- Screenshot upload with OCR to extract message text
- Company website domain-age verification
- ML classifier trained on reported scams
- Hindi language support
