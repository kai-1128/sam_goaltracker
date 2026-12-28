import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const PAGES = ["/", "/fitness", "/nutrition", "/savings", "/journal", "/achievements", "/settings"];
const sheet = (page: Page) => page.locator("dialog.sheet");
const closed = (page: Page) => expect(sheet(page)).toHaveCount(0);
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("sams-goal-tracker") ?? "{}"));
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("en-CA");
};

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
});
test.afterEach(() => expect(errors).toEqual([]));

async function addSavings(page: Page, amount: string, description = "", date?: string) {
  await page.getByRole("button", { name: "Add savings" }).click();
  await page.getByLabel("Amount").fill(amount);
  if (description) await page.getByLabel("Description").fill(description);
  if (date) await page.getByLabel("Date").fill(date);
  await page.getByRole("button", { name: "Add to savings" }).click();
}

test("every page starts empty, fits the screen and has comfortable targets", async ({ page }) => {
  for (const path of PAGES) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("button, nav a")]
        .filter((b) => b.getClientRects().length && b.getBoundingClientRect().height < 43)
        .map((b) => b.textContent),
    );
    expect(small, path).toEqual([]);
  }
  await page.goto("/");
  await expect(page.getByText("Hello, Sam.")).toBeVisible();
  await expect(page.getByText("merry christmas sam -kai", { exact: true })).toBeVisible();
  await expect(page.getByText("0 of 13")).toBeVisible();
});

test("navigation reaches all five sections", async ({ page }) => {
  await page.goto("/");
  for (const [name, path] of [["Fitness", "/fitness"], ["Nutrition", "/nutrition"], ["Savings", "/savings"], ["Journal", "/journal"], ["Home", "/"]]) {
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  }
});

test("savings: set up, add, withdraw, edit, delete, undo, and pass the target", async ({ page }) => {
  await page.goto("/savings");
  await page.getByRole("button", { name: "Set your starting point" }).click();
  await page.getByLabel("Already saved").fill("1,000.50");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await closed(page);
  await expect(page.getByText("$1,000.50").first()).toBeVisible();

  await page.getByRole("button", { name: "Add savings" }).click();
  await page.getByRole("button", { name: "Add to savings" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("above zero");
  await page.getByLabel("Amount").fill("250.25");
  await page.getByLabel("Description").fill("Payday");
  await page.getByRole("button", { name: "Add to savings" }).click();
  await closed(page);
  await expect(page.getByText("$1,250.75").first()).toBeVisible();
  await expect(page.getByText("$21,415.25")).toBeVisible();

  await page.getByRole("button", { name: "Record a withdrawal" }).click();
  await page.getByLabel("Amount").fill("99999");
  await page.getByRole("button", { name: "Record withdrawal" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("$1,250.75");
  await page.getByLabel("Amount").fill("50.75");
  await page.getByRole("button", { name: "Record withdrawal" }).click();
  await closed(page);
  await expect(page.getByText("$1,200", { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText("$1,200", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Payday/ }).click();
  await page.getByLabel("Amount").fill("350.25");
  await page.getByRole("button", { name: "Save changes" }).click();
  await closed(page);
  await expect(page.getByText("$1,300", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Payday/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await closed(page);
  await expect(page.getByText("$949.75").first()).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("$1,300", { exact: true })).toBeVisible();

  await addSavings(page, "30000");
  const grand = page.getByRole("dialog", { name: "$22,666. You did it." });
  await expect(grand).toBeVisible();
  await grand.getByRole("button").click();
  await expect(grand).toHaveCount(0);
  await expect(page.getByText("138%")).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await page.reload();
  await page.waitForTimeout(900);
  await expect(grand).toHaveCount(0);
});

test("savings: estimate appears once there is enough history", async ({ page }) => {
  await page.goto("/savings");
  await expect(page.getByText("An estimate appears after")).toBeVisible();
  await addSavings(page, "600", "One", daysAgo(29));
  await closed(page);
  await addSavings(page, "300", "Two");
  await closed(page);
  // $900 over 30 days is $30 a day.
  const due = new Date();
  due.setDate(due.getDate() + Math.ceil((22666 - 900) / 30));
  await expect(page.getByText(due.toLocaleDateString("en-US", { month: "long", year: "numeric" }))).toBeVisible();
});

test("fitness: a session with several exercises, then the first pull-up", async ({ page }) => {
  await page.goto("/fitness");
  await page.getByRole("button", { name: "Log a workout" }).click();
  await page.getByRole("button", { name: "Save workout" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("at least one exercise");
  await sheet(page).getByRole("button", { name: "Dead hangs", exact: true }).click();
  await page.getByLabel("Seconds held", { exact: true }).fill("24");
  await sheet(page).getByRole("button", { name: "Lat pulldowns", exact: true }).click();
  await page.getByRole("textbox", { name: "Weight in kg (optional)", exact: true }).fill("22.5");
  await sheet(page).getByRole("button", { name: "Assisted pull-ups", exact: true }).click();
  await page.getByRole("textbox", { name: "Assistance in kg" }).fill("30");
  await page.getByLabel("Notes").fill("Grip gave out first");
  await page.getByRole("button", { name: "Save workout" }).click();
  await closed(page);
  await expect(page.getByText("3 × 24s")).toBeVisible();
  await expect(page.getByText("3 × 5, 30 kg help")).toBeVisible();
  await expect(page.getByText("Grip gave out first")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Last time's numbers come back as a starting point.
  await page.getByRole("button", { name: "Log a workout" }).click();
  await sheet(page).getByRole("button", { name: "Dead hangs", exact: true }).click();
  await expect(page.getByLabel("Seconds held", { exact: true })).toHaveValue("24");
  await page.getByRole("button", { name: "More: Seconds held" }).click();
  await expect(page.getByLabel("Seconds held", { exact: true })).toHaveValue("29");
  await page.getByRole("button", { name: "Remove Dead hangs" }).click();
  await sheet(page).getByRole("button", { name: "Unassisted pull-ups", exact: true }).click();
  await page.getByRole("button", { name: "Save workout" }).click();
  const grand = page.getByRole("dialog", { name: "First pull-up unlocked" });
  await expect(grand).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grand).toHaveCount(0);
  await expect(page.getByText("showing off")).toBeVisible();

  await page.goto("/settings");
  await page.getByRole("button", { name: "lb" }).click();
  await page.goto("/fitness");
  await expect(page.getByText("3 × 5, 66.1 lb help")).toBeVisible();
  // Saving without touching a converted weight must not change it.
  await page.getByRole("button", { name: /Grip gave out/ }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await closed(page);
  expect((await saved(page)).workouts[0].exercises.map((e: { weightKg: number }) => e.weightKg)).toEqual([null, 22.5, 30]);

  // Deleting the pull-up takes the achievement with it.
  await page.getByRole("button", { name: /Unassisted pull-ups.*1 × 1/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await closed(page);
  await expect(page.getByText("One. Proper, unassisted.")).toBeVisible();
});

test("fitness: any exercise, with any mix of weight, reps and time", async ({ page }) => {
  await page.goto("/fitness");
  await page.getByRole("button", { name: "Log a workout" }).click();
  const any = page.getByLabel("Any exercise");
  await any.fill("Hip thrust");
  await any.press("Enter");
  const thrust = sheet(page).getByRole("region", { name: "Hip thrust" });
  await thrust.getByLabel("Reps per set", { exact: true }).fill("10");
  await thrust.getByLabel("Weight in kg", { exact: true }).fill("60");
  await thrust.getByRole("button", { name: "Add sets with a different" }).click();
  await thrust.nth(1).getByLabel("Reps per set", { exact: true }).fill("6");
  await thrust.nth(1).getByLabel("Weight in kg", { exact: true }).fill("72.5");
  await any.fill("Treadmill");
  await sheet(page).getByRole("button", { name: "Add", exact: true }).click();
  const run = sheet(page).getByRole("region", { name: "Treadmill" });
  await run.getByLabel("Sets", { exact: true }).fill("");
  await run.getByLabel("Minutes").fill("20");
  // Typed but never added: its card opens before anything is saved.
  await any.fill("Stretching");
  await page.getByRole("button", { name: "Save workout" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Stretching is added");
  await page.getByRole("button", { name: "Save workout" }).click();
  await closed(page);
  await expect(page.getByText("3 × 10, 60 kg")).toBeVisible();
  await expect(page.getByText("1 × 6, 72.5 kg")).toBeVisible();
  await expect(page.getByText("heaviest, for 6 reps")).toBeVisible();
  await expect(page.getByText("20:00").first()).toBeVisible();
  await expect(page.getByText("One. Proper, unassisted.")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Log a workout" }).click();
  await sheet(page).getByRole("button", { name: "Hip thrust", exact: true }).click();
  await expect(thrust).toHaveCount(2);
  await expect(thrust.nth(1).getByLabel("Weight in kg", { exact: true })).toHaveValue("72.5");
  await any.fill("pull up");
  await any.press("Enter");
  await expect(sheet(page).getByText("No band, no jump, no help.")).toBeVisible();
});

test("nutrition: quick logging, ratio, views, edit and delete", async ({ page }) => {
  await page.goto("/nutrition");
  const name = page.getByLabel("What did you have?");
  const kind = (k: string) => page.getByRole("region", { name: "Log a meal" }).getByRole("button", { name: k });
  await kind("Eating out").click();
  await expect(page.locator("p[role=alert]")).toContainText("Name it first");
  for (const [meal, k] of [["Soup", "Healthy"], ["Salad", "Healthy"], ["Eggs", "Healthy"], ["Ramen", "Eating out"], ["Cake", "Snacks"]]) {
    await name.fill(meal);
    await kind(k).click();
  }
  await expect(page.getByRole("img", { name: /75% healthy, 25% eating out/ })).toBeVisible();
  await expect(page.getByText("1 treat", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: /Ramen/ }).click();
  await page.getByText("Healthy / home-cooked").last().click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await closed(page);
  await expect(page.getByRole("img", { name: /100% healthy/ })).toBeVisible();

  await page.getByRole("button", { name: "Monthly" }).click();
  await expect(page.getByRole("list", { name: "Meals by week" })).toBeVisible();
  await expect(page.getByRole("img", { name: /100% healthy/ })).toBeVisible();
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(page.getByText("Nothing logged here")).toBeVisible();
  await page.getByRole("button", { name: "Weekly" }).click();

  await page.getByRole("button", { name: "Add a date or note" }).click();
  await page.getByRole("button", { name: "Save meal" }).click();
  await expect(page.getByText("Pick one of the three.")).toBeVisible();
  await sheet(page).getByLabel("What did you have?").fill("Old curry");
  await sheet(page).getByText("Eating out").click();
  await page.getByLabel("Date").fill(daysAgo(60));
  await page.getByRole("button", { name: "Save meal" }).click();
  await closed(page);
  await expect(page.getByRole("img", { name: /100% healthy/ })).toBeVisible();

  await page.getByRole("button", { name: /Old curry/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await closed(page);
  await expect(page.getByRole("button", { name: /Old curry/ })).toHaveCount(0);
  await page.reload();
  expect((await saved(page)).meals).toHaveLength(5);
});

test("journal: draft survives, page is kept, edited and deleted", async ({ page }) => {
  await page.goto("/journal");
  await page.getByLabel("Tonight").fill("Quiet night.");
  await page.getByRole("link", { name: "Savings" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/savings/);
  await page.goto("/journal");
  await expect(page.getByLabel("Tonight")).toHaveValue("Quiet night.");
  await page.getByText("Proud of").click();
  await page.getByLabel("Proud of").fill("Showing up");
  await page.getByRole("button", { name: "Keep this page" }).click();
  await expect(page.getByLabel("Tonight")).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Tonight")).toHaveValue("");

  await page.getByRole("button", { name: /Quiet night/ }).click();
  await expect(sheet(page).getByText("Showing up")).toBeVisible();
  await page.getByRole("button", { name: "Edit" }).click();
  await sheet(page).getByLabel("Tonight").fill("Quiet, good night.");
  // Leaving mid-edit asks first.
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await closed(page);
  await page.getByRole("button", { name: /Quiet, good night/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await closed(page);
  await expect(page.getByText("Blank pages.")).toBeVisible();
});

test("check-in: one a day, editable, optional", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /How was today/ }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Answer any one");
  await sheet(page).getByText("Glowing").click();
  await sheet(page).getByText("Yes").first().click();
  await page.getByRole("button", { name: "Done" }).click();
  await closed(page);
  await expect(page.getByText("Feeling glowing")).toBeVisible();
  await page.getByRole("button", { name: /Checked in/ }).click();
  await sheet(page).getByText("Tired").click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await closed(page);
  await page.goto("/journal");
  await page.getByRole("button", { name: /feeling tired/ }).click();
  await expect(sheet(page).getByRole("radio", { name: "Yes" }).first()).toBeChecked();
  expect((await saved(page)).checkIns).toHaveLength(1);
});

test("home updates from its own quick actions, and achievements follow", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Add a meal" }).click();
  await page.getByLabel("What did you have?").fill("Toast");
  await sheet(page).getByText("Healthy / home-cooked").click();
  await page.getByRole("button", { name: "Save meal" }).click();
  await closed(page);
  await page.getByRole("button", { name: "Log a workout" }).click();
  await sheet(page).getByRole("button", { name: "Negative pull-ups", exact: true }).click();
  await page.getByRole("button", { name: "Save workout" }).click();
  await closed(page);
  await addSavings(page, "11333");
  await closed(page);
  await expect(page.getByText("Saved $11,333")).toBeVisible();
  // Negatives 3 of 5 is 12%, one meal of twenty is 5%, savings 50%: 22.3% overall.
  await expect(page.getByText("22%", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "See them all" }).click();
  await expect(page.getByText("5 of 13")).toBeVisible();
});

test("backup, reset with confirmation, and restore", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: undefined }));
  await page.goto("/savings");
  await addSavings(page, "1500", "Keep me");
  await closed(page);
  await page.goto("/settings");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save a backup" }).click()]);
  const text = await readFile(await download.path(), "utf8");
  await expect(page.getByText("Last saved")).toBeVisible();

  await page.getByRole("button", { name: "Erase everything" }).click();
  const confirm = sheet(page).getByRole("button", { name: "Erase everything" });
  await expect(confirm).toBeDisabled();
  await page.getByLabel("Yes, erase all of it").check();
  await confirm.click();
  await closed(page);
  await page.goto("/savings");
  await expect(page.getByText("Quiet, for now.")).toBeVisible();

  await page.goto("/settings");
  const input = page.getByLabel("Backup file");
  await input.setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from('{"a":1}') });
  await expect(page.getByText("isn't a backup")).toBeVisible();
  await input.setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(text) });
  await expect(sheet(page).getByText("1 transaction")).toBeVisible();
  await page.getByRole("button", { name: "Replace with this backup" }).click();
  await closed(page);
  await page.goto("/savings");
  await expect(page.getByRole("button", { name: /Keep me/ })).toBeVisible();
});

test("installable, and works offline", async ({ page, context, request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ name: "sam's goal tracker", display: "standalone", theme_color: "#090909" });
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
  await page.goto("/");
  for (const link of await page.locator('link[rel="apple-touch-startup-image"], link[rel="apple-touch-icon"]').all()) {
    expect((await request.get((await link.getAttribute("href"))!)).ok()).toBe(true);
  }
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  for (const path of ["/savings", "/journal", "/"]) {
    await page.goto(path);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.fonts.check('16px "Bodoni Moda"'))).toBe(true);
  }
  await page.goto("/savings");
  await addSavings(page, "20");
  await closed(page);
  await expect(page.getByText("$20", { exact: true }).first()).toBeVisible();
  errors = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource|Failed to fetch/.test(e));
});
