const { test, expect } = require("@playwright/test");
const {
  login,
  createBookingFromFilters,
  findBookingCardByRef,
  openBookingDetailFromCard,
} = require("../helpers/bookingHelpers");
const customerName = "Ragini Kaushal";
const customerEmail = "ragini@example.com";
const phone = "9876543210";
test.describe.serial("Assignment 4 — booking reconciliation", () => {
  let bookings = [];
  test("Create two bookings and reconcile by referenc", async ({ page }) => {
    await login(
      page,
      process.env.EVENTHUB_EMAIL,
      process.env.EVENTHUB_PASSWORD,
    );

    await page.getByTestId("nav-events").click();
    const bookingOne = await createBookingFromFilters(page, {
      searchText: "World",
      category: "Conference",
      city: "Hyderabad",
      quantity: 1,
      customerName,
      customerEmail,
      phone,
    });
    expect(bookingOne.eventTitle).toBe("World Tech Summit");
    expect(bookingOne.bookingRef.length).toBeGreaterThan(0);
    expect(bookingOne.ticketCount).toBe(1);
    await page.getByRole("button", { name: "Browse More Events" }).click();
    const bookingTwo = await createBookingFromFilters(page, {
      searchText: "Dilli",
      category: "Festival",
      city: "Delhi",
      quantity: 2,
      customerName,
      customerEmail,
      phone,
    });

    expect(bookingTwo.bookingRef).not.toBe(bookingOne.bookingRef);
    expect(bookingTwo.eventTitle).not.toBe(bookingOne.eventTitle);
    expect(bookingTwo.ticketCount).toBe(2);
    bookings = [bookingOne, bookingTwo];
    console.log("bookings", bookings);
  });
  test("Reconcile My Bookings cards with the correct detail pages", async ({
    page,
  }) => {
    await login(
      page,
      process.env.EVENTHUB_EMAIL,
      process.env.EVENTHUB_PASSWORD,
    );
    await page.goto("/bookings");
    await expect(
      page.getByRole("heading", { name: "My Bookings" }),
    ).toBeVisible();
    const cardOne = findBookingCardByRef(page, bookings[0].bookingRef);
    const cardTwo = findBookingCardByRef(page, bookings[1].bookingRef);
    await expect(cardOne).toBeVisible();
    await expect(cardTwo).toBeVisible();
    await expect(cardOne).toContainText(/confirmed/i);
    await expect(cardTwo).toContainText(/confirmed/i);

    const cards = [cardOne, cardTwo];
    console.log(cards);
    for (let i = 0; i < bookings.length; i++) {
      await expect(cards[i]).toContainText(bookings[i].eventTitle);
      await expect(cards[i]).toContainText(String(bookings[i].ticketCount));
      await expect(cards[i]).toContainText(bookings[i].totalText);
    }
    expect(bookings[0].bookingRef).not.toBe(bookings[1].bookingRef);
    // Step 3 — Open the first booking detail page and cross-check all sections
    await openBookingDetailFromCard(cardOne);
    const detailValue = (label) =>
      page
        .locator("div.justify-between")
        .filter({ has: page.getByText(label, { exact: true }) }) // ← fixed
        .locator("span")
        .last();
    await expect(page.getByText(bookings[0].bookingRef).first()).toBeVisible();
    await expect(page.locator("h1")).toHaveText(bookings[0].eventTitle);
    await expect(detailValue("Email")).toHaveText(bookings[0].customerEmail);
    await expect(detailValue("Tickets")).toHaveText(
      String(bookings[0].ticketCount),
    );
    await expect(detailValue("Total Paid")).toContainText(
      bookings[0].totalText,
    );

    const idText = await detailValue("Booking ID").textContent();
    expect(Number(idText.match(/\d+/)[0])).toBeGreaterThan(0);
    // Step 4 — second booking's detail page + wrong-page check
    await page.getByRole("button", { name: "← Back to My Bookings" }).click();

    const cardTwoAgain = await findBookingCardByRef(
      page,
      bookings[1].bookingRef,
    );

    await expect(cardTwoAgain).toBeVisible();

    await openBookingDetailFromCard(cardTwoAgain);
    await expect(page.locator("h1")).toHaveText(bookings[1].eventTitle);
    await expect(detailValue("Tickets")).toHaveText("2");
    await expect(detailValue("Total Paid")).toContainText(
      bookings[1].totalText,
    );
    // Booking ONE's ref must be absent — proof we're on the right page
    await expect(page.locator("body")).not.toContainText(
      bookings[0].bookingRef,
    );
  });
});
