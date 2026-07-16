const { expect } = require("@playwright/test");

async function login(page, email, password) {
  await page.goto("/login");
  await page.getByPlaceholder("you@email.com").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await expect(page.getByTestId("nav-bookings")).toBeVisible();
}
async function createBookingFromFilters(page, bookingData) {
  const {
    searchText,
    category,
    city,
    quantity,
    customerName,
    customerEmail,
    phone,
  } = bookingData;
}

// ═══ Helper 2: book one event, return its payload ═══
async function createBookingFromFilters(page, bookingData) {
  const {
    searchText,
    category,
    city,
    quantity,
    customerName,
    customerEmail,
    phone,
  } = bookingData;

  await page.getByPlaceholder("Search events, venues…").fill(searchText);
  await page.locator("select").first().selectOption(category);
  await page.locator("select").nth(1).selectOption(city);

  const cards = await page.getByTestId("event-card");
  const card = await cards.filter({ hasText: searchText });
  await expect(card).toHaveCount(1); // polls until exactly the one match

  const eventTitle = (await card.getByRole("heading").textContent()).trim();

  await card.getByTestId("book-now-btn").click();
  await expect(page).toHaveURL(/\/events\//);

  const counter = await page.locator("#ticket-count");
  await expect(counter).toBeVisible();
  const current = Number(await counter.textContent());
  const plusButton = await page.getByRole("button", { name: "+" });
  const minusButton = await page.getByRole("button", { name: "−" }); // real minus sign −, NOT keyboard hyphen -

  for (let i = current; i < quantity; i++) await plusButton.click();
  for (let i = current; i > quantity; i--) await minusButton.click();

  await expect(counter).toHaveText(String(quantity)); // gate +
  await page.locator("#customerName").fill(customerName);
  await page.getByTestId("customer-email").fill(customerEmail);
  await page.getByPlaceholder("+91 98765 43210").fill(phone);

  await page.getByRole("button", { name: "Confirm Booking" }).click();

  await expect(
    page.getByRole("button", { name: "View My Bookings" }),
  ).toBeVisible();

  const bookingRef = (await page.locator(".booking-ref").textContent()).trim();

  const ticketsRow = page
    .locator("div.justify-between")
    .filter({ has: page.getByText("Tickets", { exact: true }) });
  const ticketCount = Number(
    (await ticketsRow.locator("span").last().textContent()).trim(),
  );

  const totalRow = page
    .locator("div.justify-between")
    .filter({ has: page.getByText("Total", { exact: true }) });
  const totalText = (
    await totalRow.locator("span").last().textContent()
  ).trim();

  return { eventTitle, bookingRef, ticketCount, totalText, customerEmail };
}

function findBookingCardByRef(page, bookingRef) {
  return page.getByTestId("booking-card").filter({ hasText: bookingRef });
}
function openBookingDetailFromCard(card) {
  card.getByRole("button", { name: "View Details" }).click();
}

module.exports = {
  login,
  createBookingFromFilters,
  findBookingCardByRef,
  openBookingDetailFromCard,
};
