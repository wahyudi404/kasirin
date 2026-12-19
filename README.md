# Kasirin

Checkout, stock, and store reports in one place.

Kasirin is a point of sale web app for a small shop or cafe. It handles checkout with split payment, product and stock management, transaction history, and sales reports. The interface is in English and prices are in Rupiah.

![Kasirin dashboard](docs/screenshots/dashboard.png)

| Checkout | Login |
| --- | --- |
| ![Checkout](docs/screenshots/checkout.png) | ![Login](docs/screenshots/login.png) |

| Products | Transactions |
| --- | --- |
| ![Products](docs/screenshots/products.png) | ![Transactions](docs/screenshots/transactions.png) |

| Reports | Settings |
| --- | --- |
| ![Reports](docs/screenshots/reports.png) | ![Settings](docs/screenshots/settings.png) |

Dark mode and the mobile layout:

| Dark mode | Mobile |
| --- | --- |
| ![Dashboard in dark mode](docs/screenshots/dashboard-dark.png) | ![Dashboard on mobile](docs/screenshots/dashboard-mobile.png) |

## Features

- Dashboard with revenue, cost, profit, transaction count, a 7 day chart, best-selling products, recent transactions, payment methods, and low stock warnings
- Checkout with product search, category filter, barcode entry, cart, discount, tax, and split payment across Cash, QRIS, Debit, and Transfer, with change calculation and a printable receipt
- Products and categories with cost price, selling price, stock, minimum stock, active status, stock adjustment, and pagination (20 per page)
- Transaction history with date, cashier, payment method, status, and search filters, pagination (20 per page), CSV export of the full filtered result, and cancel/refund that returns stock
- Reports for the admin: revenue, cost, profit, chart, best-selling products, payment method breakdown, CSV export, and print
- Username and password login. The admin creates and deletes cashier accounts; each account changes its own password in Settings. Cashiers only see their own transactions, and permissions are enforced on the server
- Dark mode, responsive layout with a mobile bottom navigation
- Sample cafe data on first install, clearly marked SAMPLE, deletable from Settings

## Built with

- Laravel 13 (PHP 8.3)
- React 19 with Inertia
- Tailwind CSS 4 and Vite
- SQLite by default

## Getting started

Requirements: PHP 8.2 or newer with the usual Laravel extensions, Composer, and Node.js.

```bash
git clone https://github.com/wxyz47/kasirin.git
cd kasirin
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm run build
php artisan serve
```

Then open http://127.0.0.1:8000 and sign in:

- Username: `admin`
- Password: `admin`

Change the admin password in Settings after the first sign in. Create cashier accounts in Settings, under Manage Accounts.

For local development with hot reload, run `npm run dev` in a second terminal instead of `npm run build`.

## Resetting the admin password

If the admin password is lost, reset it from the server:

```bash
php artisan kasirin:reset-admin-password
```

You will be asked for the new password. You can also pass it directly: `php artisan kasirin:reset-admin-password your-new-password`.

## Sample data

The seeder creates the admin account, store settings, and sample cafe products and transactions so the dashboard is alive right away. Sample records are marked SAMPLE. Delete them from Settings when you start entering real data.

## Tests

```bash
php artisan test
```

## Production

Build the frontend with `npm run build`, set `APP_ENV=production` and `APP_DEBUG=false` in `.env`, point your web server at the `public` directory, and run `php artisan migrate --seed` once. SQLite works for a single shop; switch `DB_CONNECTION` in `.env` if you prefer another database.

## License

MIT
