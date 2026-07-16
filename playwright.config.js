require("dotenv").config(); // load .env before anything else

const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  retries: 0,
  use: {
    // page.goto("/login") becomes this URL + /login
    baseURL: "https://eventhub.rahulshettyacademy.com",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});