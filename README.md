<<<<<<< HEAD
# playwright-scraper-demos
=======
@"
# Playwright Web Scraper Demo

Two Node.js + Playwright scraping scripts built to demonstrate structured extraction, rate limiting, and selector error handling on public demo sites.

## Scripts
- `scraper.js` — Scrapes pages 1–3 of `books.toscrape.com` (`title`, `price`, `rating`, `availability`, `product_url`) into `books.json` and `books.csv`.
- `quotes-scraper.js` — Scrapes pages 1–3 of `quotes.toscrape.com` (`text`, `author`, `tags`, `author_link`) into `quotes.json` and `quotes.csv`.

## Setup
```bash
npm install
npx playwright install chromium

## Usage

```bash
node scraper.js
node quotes-scraper.js
>>>>>>> 8178bff (Add Playwright book and quote scrapers with README)
