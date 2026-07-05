# KnowledgeShare 🚀

A modern, production-ready, and highly aesthetic blogging platform similar to Dev.to and Medium. Designed for developers and creators, it features a premium rich text editor workspace, connection roster overlays, and a dynamic administrative profile moderator console. 

Built using a robust, clean-architecture stack with Next.js 15 (App Router), TypeScript, Tailwind CSS, Redux Toolkit, PostgreSQL, Prisma ORM, and Docker.

---

## 🌟 Core Features

### 1. Formatting Editor Workspace & Code Snippet Builder
*   **Typography Formatting**: Seamless toolbar shortcuts for **Bold**, *Italic*, Headers (`h2`, `h3`), bulleted lists (`ul`/`li`), and blockquotes (`blockquote`) at the caret position.
*   **Multiple Photos Uploader**: Select and upload multiple local photos concurrently. Images are automatically saved to storage and injected as responsive `<figure>` tags with alt text and editable captions between paragraphs.
*   **Structured Code Builder**: Interactive popup selector prompting authors to select from 10 distinct language syntax classes (JavaScript, TypeScript, Python, HTML, CSS, JSON, SQL, Go, Rust, Bash) and paste their script.
*   **Copyable Syntax Blocks**: Code snippets inside stories are parsed dynamically, wrapping them in card-styled containers featuring a language badge and a dynamic **Copy** button.

### 2. Social Connection Lists & Interactions
*   **Interactive Connection Rosters**: Clicking the Followers and Following stat counters on profiles opens a scrollable, search-filtered Roster Overlay drawer. Easily view connections, search by name/email, and follow/unfollow individuals in real-time.
*   **Multi-Tier Engagement**: Bookmark timelines, atomic likes that trigger system notifications, and nested comments with nested reply threads.

### 3. Comprehensive Administrative Controls
*   **Global Moderation Directory**: Dedicated panel presenting users list, story libraries, and comment streams with **active searching** and **pagination** (5 items per page).
*   **Detailed User Profile Inspector**: Select any user inside the admin directory to launch a complete inspector card aggregating registration metadata, follow maps, liked posts, and written comments with inline delete hooks.

---

## 🛠️ Technology Stack

*   **Frontend Core**: Next.js 15 (App Router, Server Components & Client portals)
*   **State Management**: Redux Toolkit & Thunk (global cache slices)
*   **Database ORM**: Prisma Client & PostgreSQL
*   **Styling Design**: Tailwind CSS (custom HSL responsive schemes) & Lucide Icons
*   **Orchestration**: Docker & Docker Compose

---

## 💻 Development Guide

To run the application locally in development mode (with hot reloading enabled):

### Prerequisites
*   Node.js (v18 or newer)
*   npm (v9 or newer)
*   A running PostgreSQL database instance (local or cloud)

### Step 1: Clone and Install Dependencies
Open your terminal in the project directory and run:
```bash
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file in the root directory (you can copy `.env.example` as a starting point) and configure your variables:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/knowledgeshare?schema=public"
JWT_SECRET="your-development-jwt-secret-key-12345"
JWT_REFRESH_SECRET="your-development-jwt-refresh-secret-key-12345"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Step 3: Run Database Migrations & Seeds
Push the schema configuration to your database and seed initial categories, mock authors, and administrative credentials:
```bash
npx prisma db push
npx prisma db seed
```

### Step 4: Start the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 🚀 Production Guide

### Option A: Local Production Run
To build the optimized static production bundle and serve it locally:
```bash
npm run build
npm run start
```

### Option B: Docker Orchestration (1 Command Launch)
If you have **Docker Desktop** installed, you can spin up the Next.js server and a dedicated PostgreSQL database server with one command:
```bash
docker-compose up --build -d
```
This automatically runs database migrations, seeds the database, and exposes the app at **[http://localhost:3000](http://localhost:3000)**.
*   To stop the services: `docker-compose down`

### Option C: Deploying to Vercel
1.  **Configure Database**: Set up a hosted database (e.g., Neon or Supabase) and run `npx prisma db push` to configure the tables.
2.  **Git Push**: Push your project repository to GitHub, GitLab, or Bitbucket.
3.  **Vercel Import**: Connect your repository in Vercel.
4.  **Configure Environment Variables**: Set `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `NEXT_PUBLIC_APP_URL` in the project settings.
5.  **Build Command**: Vercel automatically runs `"postinstall": "prisma generate"` from our `package.json` to generate the client before executing `npm run build`.

---

## ☁️ Third-Party Services Configuration

### 1. Database (Neon Serverless / Supabase)
Neon computes scale down to zero when inactive, which can cause connection timeouts during a cold start. When configuring your `DATABASE_URL` for production, append connection parameters to ensure high reliability:
```text
DATABASE_URL="postgresql://neondb_owner:password@endpoint.aws.neon.tech/neondb?sslmode=require&connect_timeout=60&pool_timeout=60"
```
*   `sslmode=require`: Enforces a secure TLS connection.
*   `connect_timeout=60`: Extends the TCP handshake connection window to 60 seconds to allow cold compute nodes to wake up.
*   `pool_timeout=60`: Extends the internal pool request timeout for high-concurrency connections.

### 2. Image Cloud Storage (Cloudinary)
By default, uploaded cover images are saved to local disk storage (`public/uploads/`). To configure cloud storage via Cloudinary in production, add the credentials to your environment:
```env
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME="your-cloud-name"
CLOUDINARY_API_KEY="your-api-key"
CLOUDINARY_API_SECRET="your-api-secret"
```
*If these variables are left blank, the application automatically falls back to secure local file saves.*

### 3. Production Google OAuth
The application contains a mock OAuth bypass endpoint (`/api/auth/oauth-mock`) for offline testing. To configure production Google OAuth:
1.  Go to the [Google Cloud Console](https://console.cloud.google.com/) and configure an OAuth client ID.
2.  Set the redirect URL to: `https://yourdomain.com/api/auth/callback/google`
3.  Implement your auth callback client inside `/api/auth` using Google's userinfo profile payload.

---

## 🔑 Pre-Seeded Profiles for Evaluation
Access the login page and use these pre-seeded profiles to test different platform clearances:

| Role | Email | Password | What to Evaluate |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@knowledgeshare.com` | `password123` | Inspect role promotions, permissions switches, and the User Profile Inspector. |
| **Author** | `sarah@knowledgeshare.com` | `password123` | Draft stories using the rich editor, upload multiple photos, and add code blocks. |
| **User** | `user@knowledgeshare.com` | `password123` | Read stories, follow writers, post comments/replies, toggle likes, and bookmark. |
