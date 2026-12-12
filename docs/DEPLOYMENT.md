# JobShield — Deployment Guide (free tiers)

You need 3 pieces online: **MySQL database + Spring Boot backend + React frontend.**
Deploy in this order: database → backend → frontend → connect CORS.

## Step 1: Push to GitHub

```bash
cd jobshield
git init
git add .
git commit -m "JobShield: fake job scam detector (React + Spring Boot + MySQL)"
git branch -M main
git remote add origin https://github.com/CodeRish11/jobshield.git
git push -u origin main
```

Create the empty `jobshield` repository on GitHub first. Never commit `.env`
or real passwords — `.gitignore` already blocks them.

## Step 2: Free MySQL database

Use Aiven (free MySQL) or Railway MySQL. Create a database named `jobshield`
and note: host, port, username, password.

Your JDBC URL will look like:

```
jdbc:mysql://<host>:<port>/jobshield?useSSL=true&serverTimezone=Asia/Kolkata
```

## Step 3: Backend on Render (Docker)

1. Render dashboard → **New → Web Service** → connect the GitHub repo.
2. Root Directory: `backend`, Runtime: **Docker** (uses `backend/Dockerfile`).
   Or use **New → Blueprint** and select the repo — `render.yaml` is included.
3. Add environment variables:
   - `DB_URL` = JDBC URL from Step 2
   - `DB_USERNAME`, `DB_PASSWORD` = from Step 2
   - `ADMIN_KEY` = a long secret only you know
   - `FRONTEND_URL` = fill after Step 4 (temporary: `http://localhost:5173`)
4. Deploy, then open `https://<your-backend>.onrender.com/api/health`.
   You should see `{"status":"UP","app":"JobShield"}`.

Note: Render free tier sleeps after inactivity, so the first request can
take ~30–60 seconds. The frontend demo-mode fallback covers scoring meanwhile.

## Step 4: Frontend on Vercel

1. Vercel → **Add New → Project** → import the GitHub repo.
2. Root Directory: `frontend`. Framework preset: **Vite** (auto-detected).
3. Environment variable:
   - `VITE_API_URL` = `https://<your-backend>.onrender.com/api`
4. Deploy. Copy your Vercel URL, e.g. `https://jobshield.vercel.app`.

## Step 5: Connect CORS

In Render, set `FRONTEND_URL` to your exact Vercel URL (no trailing slash)
and redeploy the backend. Without this, the browser blocks API calls.

## Step 6: Final checks before resume

- [ ] Open live site, click "Try a fake offer" → HIGH risk result from backend
- [ ] Search "ABC" → sample approved report appears, phone/email masked
- [ ] Submit a report → use Admin section with your `ADMIN_KEY` to approve it
- [ ] GitHub README has live demo link + screenshot
- [ ] README has the live demo link and a screenshot

## Alternative: everything in Docker locally

```bash
docker compose up --build
# Frontend: http://localhost:5173   Backend: http://localhost:8080/api/health
# Admin key: change-me-admin-key
```

## Troubleshooting

| Problem | Fix |
|---|---|
| Frontend shows "demo mode: backend offline" | Backend sleeping/down or wrong `VITE_API_URL`. Open `/api/health` first. |
| CORS error in browser console | `FRONTEND_URL` on Render must exactly match the Vercel origin. |
| Backend fails to start | Check `DB_URL` format and that MySQL allows remote connections / SSL setting. |
| Approve returns 403 | `X-Admin-Key` does not match backend `ADMIN_KEY`. |
