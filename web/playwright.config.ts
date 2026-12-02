import { defineConfig, devices } from "@playwright/test";

const external = process.env.E2E_URL;

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  use: { baseURL: external ?? "http://localhost:4173/", trace: "off" },
  webServer: external ? undefined : { command: "npx vite preview --port 4173 --strictPort", url: "http://localhost:4173/", reuseExistingServer: true },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "pc", use: { viewport: { width: 1366, height: 900 } } },
  ],
});
