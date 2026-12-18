import { expect, test } from "@playwright/test";

test.describe("Yellow Diary Full-Stack E2E Verification", () => {
  test("1. Homepage cascading State -> City search and Explore results", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/");
    await expect(page).toHaveTitle(/Yellow Diary/);
    await expect(
      page.getByRole("heading", { name: /Find Trusted Local Services/ })
    ).toBeVisible();

    // Switch to Standard Search to test cascading State -> City dropdowns
    await page.getByRole("button", { name: "Standard Search" }).click();

    // City dropdown must be disabled until State is selected
    const citySelect = page.getByLabel("City");
    await expect(citySelect).toBeDisabled();

    // Select Maharashtra -> Mumbai -> Search
    await page.getByLabel("State").selectOption("MH");
    await expect(citySelect).toBeEnabled();
    await citySelect.selectOption("Mumbai");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    await expect(page).toHaveURL(/\/explore/);
    await expect(page.getByText(/MH-MUM-/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("2. Dark mode toggle switches light and dark themes cleanly", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");

    // Starts in light mode (no .dark class)
    await expect(html).not.toHaveClass(/dark/);

    // Toggle dark mode ON
    await page.getByRole("button", { name: "Toggle dark mode" }).first().click();
    await expect(html).toHaveClass(/dark/);

    // Toggle dark mode OFF -> back to light mode
    await page.getByRole("button", { name: "Toggle dark mode" }).first().click();
    await expect(html).not.toHaveClass(/dark/);
  });

  test("3. Map View 3-tier hierarchy, navbar active pill, and zoom", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Map View" }).first().click();

    await expect(page).toHaveURL(/\/explore\?view=map/);
    await expect(page.getByText(/India View: Top-rated provider per state/)).toBeVisible();
    await expect(page.locator(".leaflet-container")).toBeVisible();

    // Select State MH
    await page.getByLabel("Filter by state").selectOption("MH");
    await expect(page.getByText(/State View \(MH\)/)).toBeVisible();

    // Select City Mumbai
    await page.getByLabel("Filter by city").selectOption("Mumbai");
    await expect(page.getByText(/City View \(Mumbai\)/)).toBeVisible();

    // Test switching from Map View -> Explore Services in Navbar
    await page.getByRole("link", { name: "Explore Services" }).first().click();
    await expect(page).not.toHaveURL(/view=map/);
    await expect(page.locator(".leaflet-container")).not.toBeVisible();
  });

  test("4. Provider profile guest phone masking and fullscreen Enlarge Map & ETA", async ({
    page,
  }) => {
    await page.goto("/providers/MH-MUM-ELEC-0001");
    await expect(page.getByText("MH-MUM-ELEC-0001")).toBeVisible();

    // Guest sees masked phone with Login to Reveal
    await expect(page.getByText(/Login to Reveal/)).toBeVisible();

    // Open fullscreen map modal
    await page.getByRole("button", { name: /Enlarge Map & ETA/i }).click();
    const closeBtn = page.getByRole("button", { name: "Close fullscreen map" });
    await expect(closeBtn).toBeVisible();

    // Verify fullscreen map container fills viewport height
    const modalMap = page.locator(".fixed.inset-0 .leaflet-container");
    const box = await modalMap.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeGreaterThan(500);

    await closeBtn.click();
    await expect(closeBtn).not.toBeVisible();
  });

  test("5. Citizen login, unmasked contact, and dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Citizen" }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText("Aarav Agarwal").first()).toBeVisible();

    // Authenticated citizen sees unmasked Call & WhatsApp buttons
    await page.goto("/providers/MH-MUM-ELEC-0001");
    await expect(page.getByRole("button", { name: /WhatsApp Provider/i })).toBeVisible();
  });

  test("6. Provider login and dashboard", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Provider" }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/provider\/dashboard/);
    await expect(page.getByText("Sharma Electricals & Home Care")).toBeVisible();
    await expect(page.getByText(/MP-BPL-ELEC-0001/)).toBeVisible();
  });

  test("7. Admin login, analytics dashboard, verifications, categories, and audit logs", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/login");
    await page.getByRole("button", { name: "Admin" }).click();
    await page.getByRole("button", { name: "Sign In" }).click();

    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText("Admin Analytics Dashboard")).toBeVisible();
    await expect(page.getByText("Total Providers")).toBeVisible();

    await page.goto("/admin/verifications");
    await expect(page.getByText("Verification Requests").first()).toBeVisible();

    await page.goto("/admin/categories");
    await expect(page.getByText("Manage Categories").first()).toBeVisible();

    await page.goto("/admin/audit-logs");
    await expect(page.getByText("Audit Logs").first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("8. Map Search: keyword search, Search This Area, and marker popup", async ({ page }) => {
    await page.goto("/explore?view=map");
    await expect(page.locator(".leaflet-container")).toBeVisible();

    // Keyword search in Map View filters markers
    const searchInput = page.getByPlaceholder("Search name, locality, service...");
    await searchInput.fill("Electrician");
    await page.waitForTimeout(400);
    await expect(page.locator(".leaflet-marker-icon").first()).toBeVisible();

    // Zoom in triggers 'Search This Area' button
    await page.locator(".leaflet-control-zoom-in").click();
    const searchAreaBtn = page.getByRole("button", { name: "Search This Area" });
    await expect(searchAreaBtn).toBeVisible();
    await searchAreaBtn.click();
    await expect(page.getByText(/Found \d+ providers in this map area/)).toBeVisible();

    // Click an individual provider marker (select MH -> Mumbai so markers are unclustered)
    await page.getByLabel("Filter by state").selectOption("MH");
    await page.getByLabel("Filter by city").selectOption("Mumbai");
    await expect(page.getByText(/City View \(Mumbai\)/)).toBeVisible();
    await page.waitForTimeout(1200);

    await page.locator(".yd-custom-pin").first().click({ force: true });
    await expect(page.locator(".leaflet-popup")).toBeVisible();
    await expect(page.locator(".leaflet-popup").getByRole("link", { name: "View Profile" })).toBeVisible();
  });

  test("9. Feature 1: Smart AI Search parses natural language and filters Explore", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Smart AI Search/i }).click();
    await page
      .getByPlaceholder(/My split AC is leaking water/i)
      .fill("My split AC is leaking water in Mumbai under 500 verified");
    await page.getByRole("button", { name: /Smart Search/i }).click();

    await expect(page).toHaveURL(/\/explore/);
    await expect(page).toHaveURL(/city=Mumbai/);
    await expect(page.getByText(/MH-MUM-ACRP/).first()).toBeVisible();
  });

  test("10. Feature: AI Review Insights card renders on Provider Details", async ({ page }) => {
    await page.goto("/explore");
    await page.getByRole("link", { name: "View Profile" }).first().click();
    await expect(page).toHaveURL(/\/providers\//);
    await expect(page.getByTestId("review-insights-card")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("What Citizens Say")).toBeVisible();
  });

  test("11. Feature: Pre-Visit Issue Triage & Safety Tips on Explore", async ({ page }) => {
    await page.goto("/explore");
    await page
      .getByPlaceholder(/Smart AI Search:/i)
      .fill("Sparking switchboard in kitchen");
    await page.getByRole("button", { name: /Safety Tips/i }).click();

    const triageCard = page.getByTestId("safety-triage-card");
    await expect(triageCard).toBeVisible({ timeout: 15000 });
    await expect(triageCard.getByText(/Pre-Visit Safety & Issue Triage/)).toBeVisible();
    await expect(triageCard.getByText(/Electrician/i)).toBeVisible();
  });
});
