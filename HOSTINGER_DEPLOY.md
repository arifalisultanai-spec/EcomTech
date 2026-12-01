# Deploying TechAiMart to Hostinger (phpMyAdmin MySQL + Node.js + Domain)

This project runs a single Node.js Express server (`server.ts` / compiled `server.mjs`) that serves:
- **White-Label Web Storefront** (`/`, `/categories`, `/catalog/*`, `/products/*`, `/contact`)
- **CMS & Store Admin Console** (`/admin`)
- **Shared JSON REST API** (`/api/*`) for both the web storefront and your native Android app
- **Uploaded Assets** (`/uploads/*` backed by `/public/uploads` or cloud storage)

---

## Step 1: Create MySQL Database & Import `schema.sql` in Hostinger phpMyAdmin

1. Log in to **Hostinger hPanel** -> **Databases** -> **Management**.
2. Create a new **MySQL Database** and **MySQL User** (e.g., `u123456789_techaimart`). Note down:
   - `DB_HOST` (usually `localhost` or the MySQL hostname shown in hPanel)
   - `DB_PORT` (`3306`)
   - `DB_NAME`
   - `DB_USER`
   - `DB_PASSWORD`
3. Click **Enter phpMyAdmin** next to your newly created database.
4. Select your database on the left sidebar, open the **Import** tab, choose `/schema.sql` from this project, and click **Import** (or **Go**).
   - This creates all 15 normalized tables (`site_settings`, `page_sections`, `media_library`, `categories`, `products`, `product_images`, `navigation_links`, `users`, `admin_credentials`, `orders`, `order_items`, `product_reviews`, `refund_requests`, `wallet_transactions`, `contact_messages`).

> Note: When `DB_HOST`, `DB_USER`, and `DB_NAME` are set, the server automatically switches from local JSON fallback mode (`./data/store.json`) to a pooled MySQL connection via `mysql2/promise`.

---

## Step 2: Configure Environment Variables (`.env`)

Generate strong random secrets on your local machine or server before setting `.env`:
```bash
node -e "console.log('SESSION_SECRET=' + require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log('ADMIN_API_KEY=tam_live_' + require('crypto').randomBytes(24).toString('hex'))"
```

Create `.env` (or enter these in Hostinger hPanel **Environment Variables**):
```env
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com

# Hostinger phpMyAdmin MySQL Connection Pool
DB_HOST=localhost
DB_PORT=3306
DB_USER=u123456789_user
DB_PASSWORD=your_mysql_password
DB_NAME=u123456789_techaimart

# Private Security Credentials (never prefix with VITE_)
SESSION_SECRET=<64+_char_random_hex>
ADMIN_PASSCODE=<your_strong_admin_passcode>
ADMIN_API_KEY=<your_strong_api_key>

# Image Upload Storage ('local' writes to /public/uploads; set 'supabase' for external cloud storage)
STORAGE_DRIVER=local
PUBLIC_BASE_URL=
```

---

## Step 3: Deploy Option A — Hostinger Node.js Web App (hPanel)

1. Upload or connect your Git repository in Hostinger hPanel -> **Websites** -> **Node.js Web App**.
2. Select **Node.js `20.x` or `22.x`**.
3. Set **Build Command**:
   ```bash
   npm install && npm run build
   ```
4. Seed initial CMS sections, navigation menus, settings, categories, and sample products once your `.env` is configured:
   ```bash
   npm run seed
   ```
   *(Safe and idempotent — skips existing records using `INSERT IGNORE` / `ON DUPLICATE KEY UPDATE`.)*
5. Set **Start Command**:
   ```bash
   npm run start:prod
   ```
6. Point your domain under **Domains / DNS** and enable **Force HTTPS / SSL**.

---

## Step 4: Deploy Option B — Hostinger VPS (Ubuntu + PM2 + Nginx)

1. Clone your project, install dependencies, build, and seed MySQL:
   ```bash
   npm install
   npm run build
   cp .env.example .env
   # Edit .env with your Hostinger MySQL credentials and strong secrets
   npm run seed
   ```
2. Start and persist with PM2:
   ```bash
   pm2 start ecosystem.config.cjs
   pm2 save
   pm2 startup
   ```
3. Configure Nginx reverse proxy (`/etc/nginx/sites-available/yourdomain.com`):
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com www.yourdomain.com;

       client_max_body_size 10M;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```
4. Enable SSL:
   ```bash
   sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com
   ```

---

## Step 5: Preserving Uploaded Images (`/public/uploads`) Across Redeploys

By default (`STORAGE_DRIVER=local`), images uploaded via `/admin` -> **Media Library** or **Banners & Page Text** are saved to `/public/uploads` and served at `/uploads/<filename>`.

- **Important on Redeploys**: Back up `/public/uploads` before overwriting the app directory or replacing a Git deployment folder, or symlink `/public/uploads` to a persistent folder outside your release directory (for example `ln -s /home/<user>/shared-uploads /path/to/app/public/uploads`).
- **Optional Cloud Storage**: To offload uploads to Supabase Storage without changing frontend code, set `STORAGE_DRIVER=supabase`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` in `.env`.

---

## Step 6: Managing Your Live Site & Connecting Android

- Open `https://yourdomain.com/admin`:
  - **General & Branding**: Edit site name, logo, favicon, theme colors, support phone/email/WhatsApp, currency symbol, and SEO meta title/description.
  - **Banners & Page Text**: Edit desktop/mobile hero banners, promo announcements, brand story, section headings, and footer copyright text.
  - **Menus & Footer**: Reorder, toggle, or add links in header and footer columns.
  - **Media Library**: Upload, search, edit alt text, copy URLs, and reuse assets across products, categories, and banners.
  - **ContactUs**: Update Contact Us headings, support email, phone line, address, support hours, and track notice.
- For your Android app, point Retrofit `BASE_URL` to `https://yourdomain.com/api/` and fetch `GET /api/config` on launch to hydrate all dynamic branding, navigation, and page sections.
