import fs from "node:fs/promises";
import { chromium } from "playwright";
import { createObjectCsvWriter } from "csv-writer";

const PAGE_URLS = [
  "https://quotes.toscrape.com/page/1/",
  "https://quotes.toscrape.com/page/2/",
  "https://quotes.toscrape.com/page/3/",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function scrapePage(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  const cards = page.locator(".quote");
  const count = await cards.count();
  const rows = [];

  for (let i = 0; i < count; i++) {
    const card = cards.nth(i);
    let text = "";
    let author = "";
    let tags = "";
    let author_link = "";

    try {
      const rawText = (await card.locator(".text").first().textContent())?.trim() ?? "";
      text = rawText.replace(/^[“"]|[”"]$/g, "");
    } catch {
      text = "MISSING_TEXT";
    }

    try {
      author = (await card.locator(".author").first().textContent())?.trim() ?? "MISSING_AUTHOR";
    } catch {
      author = "MISSING_AUTHOR";
    }

    try {
      const tagTexts = await card.locator(".tags .tag").allTextContents();
      tags = tagTexts.map((t) => t.trim()).filter(Boolean).join(" | ");
    } catch {
      tags = "";
    }

    try {
      const href = await card.locator("span a").first().getAttribute("href");
      author_link = href ? new URL(href, page.url()).href : "";
    } catch {
      author_link = "";
    }

    rows.push({ text, author, tags, author_link });
  }

  return rows;
}

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const allQuotes = [];

  try {
    for (let i = 0; i < PAGE_URLS.length; i++) {
      const url = PAGE_URLS[i];
      console.log(`Scraping page ${i + 1}: ${url}`);
      const pageQuotes = await scrapePage(page, url);
      allQuotes.push(...pageQuotes);

      if (i < PAGE_URLS.length - 1) {
        const delayMs = 1500;
        console.log(`Waiting ${delayMs}ms before next page...`);
        await sleep(delayMs);
      }
    }

    await fs.writeFile("quotes.json", JSON.stringify(allQuotes, null, 2), "utf8");

    const csvWriter = createObjectCsvWriter({
      path: "quotes.csv",
      header: [
        { id: "text", title: "text" },
        { id: "author", title: "author" },
        { id: "tags", title: "tags" },
        { id: "author_link", title: "author_link" },
      ],
    });
    await csvWriter.writeRecords(allQuotes);

    console.log(`Saved ${allQuotes.length} records to quotes.json and quotes.csv`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error("Scraper failed:", err);
  process.exitCode = 1;
});