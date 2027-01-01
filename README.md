# Rapid Relief Pharmacy Dashboard

A modern Pharmacy Inventory Management System built with **Next.js (App Router)**, **Tailwind CSS**, **Recharts**, and **MongoDB Atlas (Mongoose)** — configured for **Pakistani Rupees (`Rs.` / `PKR`)** and automatic deployment on **Vercel**.

## Tabs Included
1. **Dashboard** — KPI cards, Stock Movement & Usage chart, Inventory Health donut chart, Quick Actions, Inventory preview table, Priority Alerts & Recent POs.
2. **Inventory** — Full CRUD (Add / Edit / Delete / Stock +/-), search, status & category filters, CSV export.
3. **Purchasing** — Purchase Order creation, Pakistani supplier directory, and **Receive Stock** workflow (automatically adds received quantities to Inventory).
4. **Sales** — POS / Dispense cart with Cash, Card, and JazzCash / EasyPaisa support (automatically deducts sold quantities from Inventory).
5. **Reports** — Monthly revenue trend, stock value by category, flagged items audit, and CSV export.
6. **Users** — Staff directory, roles (Admin, Pharmacist, Cashier, Inventory Manager), and active/inactive toggles.
7. **Settings** — Pharmacy profile, drug license #, alert thresholds, MongoDB connection status, and one-click sample data seeding.

## Local Setup

```bash
npm install
cp .env.example .env.local
# Paste your MongoDB Atlas URI into .env.local
npm run dev
```

Open `http://localhost:3000`. If `MONGODB_URI` is not set yet, the app runs seamlessly in **Demo Mode** with realistic Pakistani pharmacy data.

## GitHub → Vercel → MongoDB Atlas Setup

### 1. Push to GitHub
```bash
git remote add origin https://github.com/rapidpharmacy/dashboard.git
git branch -M main
git push -u origin main
```

### 2. Configure MongoDB Atlas (Free Tier)
1. Create a free **M0 Cluster** in MongoDB Atlas.
2. Under **Database Access**, create a database user (save the username & password).
3. Under **Network Access**, click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** (required for Vercel serverless functions).
4. Click **Connect** → **Drivers** → copy the connection string and add `/rapid-pharmacy` before `?retryWrites=true`:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/rapid-pharmacy?retryWrites=true&w=majority
   ```

### 3. Connect Vercel to GitHub
1. In Vercel, click **Add New → Project** and import `rapidpharmacy/dashboard`.
2. Under **Environment Variables**, add:
   - Key: `MONGODB_URI`
   - Value: your MongoDB Atlas connection string
3. Click **Deploy**.
4. Once live, open your Vercel URL → **Settings** tab → click **Seed Sample Data** to populate MongoDB Atlas.

From then on, every `git push` to `main` automatically deploys straight to Vercel and persists data straight to MongoDB Atlas!
