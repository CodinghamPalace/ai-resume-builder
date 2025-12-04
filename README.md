# Resumify AI

## Introduction

Resumify AI is a guided resume-building platform that blends a Laravel backend with an Inertia-powered React frontend. Candidates can draft every section of their resume, preview the results in real time, and export polished PDFs with AI‑assisted copy. Local drafts, progress tracking, and custom themes ensure users can pause and resume their work without losing context.

## Tech Stack

- Laravel 12 (PHP 8.4) for the backend API, queues, and Blade/Inertia rendering
- MySQL-compatible database layer using Eloquent models and migrations
- Inertia.js bridging Laravel and React routing
- React 19 + TypeScript + Vite for the SPA-like frontend
- Tailwind CSS with shadcn/ui and Radix primitives for UI components
- Pest for feature and unit tests

## Backend Environment Setup

Create a `.env` file (or copy `.env.example`) and provide the values below:

```ini
APP_NAME="Resumify AI"
APP_ENV=local
APP_KEY=
APP_DEBUG=true
APP_URL=http://localhost:8000

LOG_CHANNEL=stack

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=resumify_ai
DB_USERNAME=root
DB_PASSWORD=

CACHE_DRIVER=file
QUEUE_CONNECTION=database
SESSION_DRIVER=file

FILESYSTEM_DISK=public

OPENAI_API_KEY=
```

> After filling the template, run `php artisan key:generate` to populate `APP_KEY` and adjust values to match your local database credentials.

## Running the Project Locally

### Backend (Laravel API)
1. `composer install`
2. Copy `.env.example` to `.env`, update the values (see template above), then run `php artisan key:generate`
3. Run migrations: `php artisan migrate`
4. (Optional) Seed demo data: `php artisan db:seed`
5. Start the API: `php artisan serve`

### Frontend (Vite + React)
1. `npm install`
2. Start the dev server (runs on Vite port 5173 by default): `npm run dev`
3. Keep the Laravel server running simultaneously—Inertia will proxy requests between the two.
 

