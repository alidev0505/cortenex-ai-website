# 🚀 Cortenex AI — Website & Platform Guide

Welcome to the **Cortenex AI** website project. This repository contains the complete production-ready, fully responsive web application with 3D canvas visuals, smooth animations, interactive case studies, and lead capture.

---

## ⚡ Quick Start (Run in 1 Step)

### Option A: Double-Click (Windows)
Simply double-click the **`start.bat`** file in the root folder. It will start the development server and open the website.

---

### Option B: From Terminal (PowerShell / Command Prompt)

1. Open your terminal in this project folder:
   ```powershell
   cd frontend
   ```

2. Run the development server:
   ```powershell
   npx yarn start
   ```
   *(Or using npm if you prefer: `npm start`)*

3. Open your browser at:
   👉 **`http://localhost:3000`**

---

## 🛠️ Prerequisites

- **Node.js**: v18.0.0 or higher ([Download Node.js](https://nodejs.org/))
- **Yarn / NPM**: Included automatically with Node (`npx yarn` works without installing Yarn globally)

---

## 📦 Project Structure

```
cortenex-ai-website/
├── start.bat                  <-- 1-Click launcher for Windows
├── README.md                  <-- This documentation
├── frontend/                  <-- React 19 Frontend Application
│   ├── public/
│   │   ├── index.html         <-- Full SEO meta tags, OpenGraph, Schema.org
│   │   └── favicon.svg        <-- Cortenex AI vector favicon
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.js      <-- Responsive navbar with mobile drawer
│   │   │   ├── Footer.js      <-- Responsive footer with social links & newsletter
│   │   │   ├── NeuralCore.js  <-- Interactive 3D Neural Reactor
│   │   │   ├── SocialIcons.js <-- SVG icon system (LinkedIn, GitHub, IG, Threads, Pinterest)
│   │   │   └── motion/        <-- Micro-motion animations & vision stream blocks
│   │   ├── data/
│   │   │   ├── content.js     <-- Core content, navigation, services, case studies
│   │   │   └── caseDetails.js <-- Deep architectural case study deep dives
│   │   ├── pages/
│   │   │   ├── Home.js        <-- Landing page with 3D Hero, Bento & Testimonial
│   │   │   ├── Services.js    <-- Services, engagement models, and business FAQs
│   │   │   ├── Work.js        <-- Portfolio with industry filters
│   │   │   ├── CaseStudy.js   <-- Single case study details with architecture flow
│   │   │   ├── About.js       <-- Studio story, team, values, process
│   │   │   └── Contact.js     <-- Interactive scope builder, WhatsApp & email channel
│   │   └── App.js             <-- Dynamic page titles, router & smooth scrolling
│   └── package.json
└── backend/                   <-- FastAPI + Neon PostgreSQL Backend
    ├── server.py              <-- Form enquiries, CMS and newsletter API
    ├── admin_db.py            <-- Neon PostgreSQL & local JSON dual-driver engine
    ├── requirements.txt       <-- Python dependencies
    └── .env.example           <-- PostgreSQL connection & CORS configuration
```

---

## 🌐 Pages Overview

| Page | URL | Purpose |
|------|-----|---------|
| **Home** | `/` | 3D Neural Reactor hero, services bento, case spotlights, interactive sequence |
| **Services** | `/services` | Service breakdowns, 3 engagement models, client FAQs |
| **Work** | `/work` | Portfolio with industry filters (Ecommerce, Education, Real Estate, etc.) |
| **Case Study** | `/work/:slug` | In-depth case breakdown with system architecture and verified metrics |
| **About** | `/about` | Mission, engineering rules, process strip, domain knowledge |
| **Contact** | `/contact` | Interactive service/budget pills, direct WhatsApp, direct emails |

---

## 📱 Responsiveness

The entire website is tested and optimized across all viewports:
- 📱 **Mobile** (320px – 640px): Compact cards, horizontal scrollable filter pills, touch-friendly tap targets, hamburger navigation drawer.
- 💻 **Tablet** (768px – 1024px): 2-column balanced grids.
- 🖥️ **Desktop** (1024px+): Full 3D interactive physics canvas, 3-column bentos, high-resolution visuals.

---

## ⚙️ Building for Production / Deployment

To build an optimized production bundle ready to deploy on **Vercel**, **Netlify**, or **Cloudflare Pages**:

```powershell
cd frontend
npx yarn build
```

This creates a `frontend/build/` folder that can be dragged and dropped into Netlify or connected via GitHub to Vercel.

---

## 🔌 Backend Setup (FastAPI + Neon PostgreSQL)

The backend provides the Admin CMS API, portfolio case study retrieval, dynamic sitemap, SEO management, contact submissions, and newsletter subscriptions.

### Running Backend Locally:
1. `cd backend`
2. Create virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\activate
   ```
3. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
4. Copy `.env.example` to `.env` and configure:
   ```env
   DATABASE_URL=postgresql://your_user:your_password@ep-your-instance.region.aws.neon.tech/neondb?sslmode=require
   STORAGE_BACKEND=json
   ADMIN_JWT_SECRET=your_secure_random_jwt_secret
   CORS_ORIGINS=https://cortenexai.com,https://www.cortenexai.com,http://localhost:3000
   ```
5. Run the server:
   ```powershell
   python -m uvicorn server:app --reload --port 8000
   ```
   ```
