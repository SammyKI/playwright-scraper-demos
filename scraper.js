import fs from "node:fs/promises";
import { chromium } from "playwright";
import { createObjectCsvWriter } from "csv-writer";

const PAGE_URLS = [
  "https://books.toscrape.com/",
  "https://books.toscrape.com/catalogue/page-2.html",
  "https://books.toscrape.com/catalogue/page-3.html",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function scrapePage(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  const cards = page.locator("article.product_pod");
  const count = await cards.count();
  const rows = [];

  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    let title = "";
    let price = "";
    let rating = "";
    let availability = "";
    let product_url = "";

    try {
      title = (await card.locator("h3 a").getAttribute("title"))?.trim() ?? "";
    } catch {
      title = "MISSING_TITLE";
    }

    try {
      price = (await card.locator(".price_color").first().textContent())?.trim() ?? "";
    } catch {
      price = "MISSING_PRICE";
    }

    try {
      const classAttr = (await card.locator(".star-rating").first().getAttribute("class")) ?? "";
      rating = classAttr.replace("star-rating", "").trim() || "UNKNOWN";
    } catch {
      rating = "MISSING_RATING";
    }

    try {
      availability =
        (await card.locator(".instock.availability").first().textContent())?.replace(/\s+/g, " ").trim() ??
        "";
    } catch {
      availability = "MISSING_AVAILABILITY";
    }

    try {
      const href = await card.locator("h3 a").getAttribute("href");
      product_url = href ? new URL(href, page.url()).href : "";
    } catch {
      product_url = "";
    }

    rows.push({ title, price, rating, availability, product_url });
  }

  return rows;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const allBooks = [];

  try {
    for (let i = 0; i < PAGE_URLS.length; i++) {
      const url = PAGE_URLS[i];
      console.log(`Scraping page ${i + 1}: ${url}`);
      const pageBooks = await scrapePage(page, url);
      allBooks.push(...pageBooks);

      if (i < PAGE_URLS.length - 1) {
        const delayMs = 1500;
        console.log(`Waiting ${delayMs}ms before next page...`);
        await sleep(delayMs);
      }
    }

    await fs.writeFile("books.json", JSON.stringify(allBooks, null, 2), "utf8");

    const csvWriter = createObjectCsvWriter({
      path: "books.csv",
      header: [
        { id: "title", title: "title" },
        { id: "price", title: "price" },
        { id: "rating", title: "rating" },
        { id: "availability", title: "availability" },
        { id: "product_url", title: "product_url" },
      ],
    });
    await csvWriter.writeRecords(allBooks);

    console.log(`Saved ${allBooks.length} records to books.json and books.csv`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("Scraper failed:", err);
  process.exitCode = 1;
});