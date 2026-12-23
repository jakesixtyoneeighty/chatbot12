import { generateId } from "ai";

export function generateRandomTestUser() {
  const email = `test-${generateId()}@playwright.com`;
  const password = generateId();

  return {
    email,
    password,
  };
}

export function generateTestMessage() {
  return `Test message ${Date.now()}`;
}
