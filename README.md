<p align="center"><img src="public_html/logo.svg" width="96" alt="Calcudo logo"></p>

# Calcudo

A simple cashier and sales book for small shops that accept **Pi**.

Live app: https://calcudo.shop (open in **Pi Browser**)

Built for the **Pi Next Hackathon 2026**.

| Home | Cashier | Payment | Pi QR | Report | Dark / English |
|---|---|---|---|---|---|
| <img src="docs/screenshots/1-home.png" width="120"> | <img src="docs/screenshots/2-cashier.png" width="120"> | <img src="docs/screenshots/3-payment.png" width="120"> | <img src="docs/screenshots/4-pi-qr.png" width="120"> | <img src="docs/screenshots/5-report.png" width="120"> | <img src="docs/screenshots/6-dark-en.png" width="120"> |

## The problem

More small shops in Indonesia (warung, kiosks, market sellers) now accept Pi, but most still write their Pi sales on paper. Calcudo gives them a quick, free way to keep clean records in Pi.

## Features

- **Sign in with Pi** (Pi Authentication SDK). No email or phone number.
- **Demo mode** with every feature unlocked and sample data.
- **8 business types**: grocery shop, food & drinks stall, general store, services, coffee shop, clothing store, phone & top-up shop, cake & bakery. Categories and starter products follow the type.
- **Cashier**: categories, search, quick-amount keypad, quantities, Pi received and change, receipts.
- **Receive Pi by QR**: the cashier shows a QR of the merchant's own Pi wallet with the exact amount and a memo. Calcudo polls the Pi Mainnet blockchain (Horizon `api.mainnet.minepi.com`) and confirms the payment automatically. Pi goes straight to the merchant; the app never holds funds.
- **Shops that accept Pi**: an opt-in public directory so Pioneers can find where to spend Pi.
- **Report**: today, last 7 days, monthly, gross and net profit, recent sales with receipts.
- **Share receipt as an image** (Web Share API with PNG download fallback).
- **Cost price & gross profit**: each product can carry a cost price; reports show gross profit and net profit after expenses.
- **Cashier accounts + owner PIN**: staff sell in cashier mode; reports, products, settings and sale deletion are locked behind the owner PIN (SHA-256 hash, stored on the device).
- **Cloud backup & restore**: a copy of the shop's records on the Calcudo server, linked only to the Pi user ID, restorable on a new phone.
- **16 languages**: English, Bahasa Indonesia, Tiếng Việt, Filipino, ไทย, 한국어, 简体中文, 繁體中文, हिन्दी, اردو, Türkçe, Français, Español, Português, Русский, العربية (Arabic and Urdu right-to-left). Follows the phone by default.
- **Light & dark mode**, works offline (service worker), installable.
- **Help**: built-in FAQ plus in-app support tickets (Pi sign-in); answered from a separate admin panel at `/admin/` (password set with `set-admin.sh`, stored only as a hash outside the web root), which also moderates the shop directory.

| Plan | Price | Adds |
|---|---|---|
| Free | free | up to 10 products, cashier, receipts, daily & 7-day report |
| Basic | 43 Pi / 30 days | unlimited products, customer credit (kasbon), cloud backup |
| Business | 66 Pi / 30 days | everything in Basic + cost price & gross profit, expenses & net profit, monthly report, best sellers, CSV export |
| Pro | 99 Pi / 30 days | everything in Business + stock & low-stock alerts, discounts, cashier accounts with owner PIN |

Plans are paid with **Pi Payments**. Paying again adds 30 days. Pi only: no fiat, no other tokens, no external redirects.

## How Pi is used

| Step | Client (`app.js`) | Server (`api.php`) |
|---|---|---|
| Sign-in | `Pi.authenticate(['username','payments'])` | verifies the access token with `GET /v2/me` |
| Approve | `onReadyForServerApproval(paymentId)` | checks user, amount and metadata, then `POST /v2/payments/{id}/approve` |
| Complete | `onReadyForServerCompletion(paymentId, txid)` | `POST /v2/payments/{id}/complete`, extends the user's plan by 30 days (idempotent per payment) |
| Recovery | `onIncompletePaymentFound` | completes or cancels the pending payment |

## Privacy

Products, sales, credit and expenses are stored on the user's device (`localStorage`). The server stores the Pi user ID, the plan, its end date and payment IDs and, only if the merchant uses Cloud backup, one backup file per user outside the web root. See `public_html/privacy.html`.

## Project structure

```
public_html/        web root
  index.html        app shell
  app.js            UI and Pi SDK calls
  i18n-*.js         translations (15 languages, English is the source)
  api.php           Pi token check, payment approve/complete, shop directory, cloud backup
  sw.js, manifest.json, icons
  about.html, privacy.html, terms.html
pi-config.example.php   copy to ../pi-config.php (outside the web root)
```

## Run your own copy

1. PHP 7.4+ with cURL, HTTPS domain.
2. Upload `public_html/` to your web root.
3. Copy `pi-config.example.php` to `pi-config.php` one level above the web root and put your Pi **Server API key** in it.
4. Register the app in the Pi Developer Portal (`develop.pi` in Pi Browser), set the app URL, and place `validation-key.txt` in the web root.
5. Open the app from Pi Browser. Add `?sandbox=1` to test in the Pi sandbox.

## Bahasa Indonesia

Calcudo adalah aplikasi kasir dan buku penjualan sederhana untuk toko kecil yang menerima Pi. Masuk dengan akun Pi, simpan daftar barang dengan harga dalam Pi, catat penjualan sekali ketuk, dan lihat total harian serta 7 hari terakhir.

## License

MIT. `public_html/qr.js` bundles "QRCode for JavaScript" (c) 2009 Kazuhiko Arase (MIT) as packaged in qrcode-terminal (Apache-2.0).
