# Pishori Prestige — Laravel 11 + MySQL Backend

REST API powering **Pishori Prestige** (`Pure by Nature. Prestige in Every Grain.`).

## Requirements
- PHP `>= 8.2` (with `pdo_mysql`, `mbstring`, `openssl`, `curl`, `json`)
- Composer `>= 2.6`
- MySQL `>= 8.0` (`InnoDB`)

## Setup Steps

1. **Install dependencies:**
   ```bash
   cd backend
   composer install
   ```

2. **Configure environment & MySQL database:**
   ```bash
   cp .env.example .env
   php artisan key:generate
   ```
   Create the MySQL database (`CREATE DATABASE pishori_prestige CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`) and set `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `FIREBASE_PROJECT_ID`, `ADMIN_EMAILS`, and `MPESA_*` credentials in `.env`.

3. **Run migrations & seeders:**
   ```bash
   php artisan migrate --seed
   php artisan storage:link
   ```

4. **Start the Laravel API server:**
   ```bash
   php artisan serve --port=8000
   ```

5. **Connect the Next.js Frontend:**
   In `frontend/.env.local`, set:
   ```env
   LARAVEL_API_URL=http://127.0.0.1:8000
   ```
   The Next.js frontend automatically routes API and server-side catalog/order/admin calls to Laravel when `LARAVEL_API_URL` is configured.
