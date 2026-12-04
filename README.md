# Pishori Prestige — Pure Mwea Pishori Rice E-Commerce Platform

**Pure by Nature. Prestige in Every Grain.**

## Project Architecture

- `frontend/` — Next.js 16 (App Router, TypeScript, Tailwind CSS v4, Framer Motion) storefront, multi-step checkout, customer account dashboard, and admin console.
- `backend/` — Laravel 11 REST API + MySQL (`InnoDB`) schema, Eloquent models, Sanctum + Firebase Google ID Token verification, Safaricom M-Pesa Daraja service, and admin RBAC endpoints.

## Running Locally

### 1. Laravel + MySQL Backend (`backend/`)
Requires PHP `>= 8.2`, Composer, and MySQL `>= 8.0`.
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# Configure MySQL DB_DATABASE/DB_USERNAME/DB_PASSWORD in .env
php artisan migrate --seed
php artisan storage:link
php artisan serve --port=8000
```

### 2. Next.js Storefront (`frontend/`)
```bash
cd frontend
npm install
# Set LARAVEL_API_URL=http://127.0.0.1:8000 in frontend/.env.local to route all traffic to Laravel + MySQL
npm run dev
```
> Note: When `LARAVEL_API_URL` is unset in `frontend/.env.local`, the Next.js storefront uses its built-in SQLite preview fallback so you can preview the UI standalone without PHP/MySQL running.
