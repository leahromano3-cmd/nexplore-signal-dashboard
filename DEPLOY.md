# Deploy Nexplore Signal Dashboard to Vercel
## Free hosting, takes about 5 minutes

---

## Step 1 — Add your Google Sheet ID

Open `src/config.js` and replace `YOUR_GOOGLE_SHEET_ID_HERE` with your actual Sheet ID.

**Also make your Google Sheet publicly readable:**
1. Open your Google Sheet
2. Click Share → Change to "Anyone with the link" → Viewer
3. Copy the link — the ID is the long string between `/d/` and `/edit`

---

## Step 2 — Push to GitHub

1. Create a free account at **github.com** if you don't have one
2. Create a new repository called `nexplore-signal-dashboard` (private is fine)
3. Upload all the files in this folder to that repo

**Easiest way (no command line needed):**
- On GitHub, click "uploading an existing file"
- Drag in the entire `nexplore_dashboard` folder
- Commit directly to main

---

## Step 3 — Deploy on Vercel (free forever)

1. Go to **vercel.com** → Sign up with GitHub
2. Click "Add New Project"
3. Import your `nexplore-signal-dashboard` repo
4. Vercel auto-detects React — just click **Deploy**
5. Done. You'll get a URL like `nexplore-signals.vercel.app`

**That's it.** Every time your scripts update the Google Sheet,
the dashboard reflects the new data automatically on the next page load.

---

## Optional: Custom domain

If Nexplore has a domain, you can add a subdomain like `signals.nexploreusa.com`:
1. In Vercel → Project Settings → Domains
2. Add your domain and follow the DNS instructions

---

## How data flows

```
Python scripts (run daily on PythonAnywhere)
    ↓
Google Sheets (the live database)
    ↓
Dashboard (reads Sheet on page load, no backend needed)
    ↓
Anyone with the link can view it
```

The dashboard reads your Google Sheet as a public CSV every time someone opens it
(or every hour if auto-refresh is enabled in config.js). No server, no database,
no maintenance — just a free static site that stays current.

---

## Sharing the dashboard

Once deployed, share the Vercel URL with anyone on your team.
The dashboard is read-only — viewers can filter and search but can't change data.

To password protect it: Vercel Pro ($20/mo) supports password protection,
or you can add a simple password gate in the React code (ask Claude to add one).
