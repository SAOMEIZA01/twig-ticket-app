# TicketApp — Twig (PHP) Implementation

This is the Twig/PHP implementation of the TicketApp for HNG Stage 2.

## Features
- Landing page with wave hero and decorative circles
- Auth (Login / Signup) simulated via `ticketapp_session` (server session + localStorage)
- Dashboard with ticket stats
- Ticket Management (Create, Read, Update, Delete) via `/api.php` endpoints
- Tickets stored in `data/tickets.json`
- Accessible HTML and responsive CSS

## Example credentials
- Email: `test@example.com`
- Password: `Password123!`

## How to run locally
1. Install dependencies (requires composer):
```bash
composer install
