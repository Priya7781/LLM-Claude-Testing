import { Page, expect } from '@playwright/test';

export class LoginPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async openLoginPage() {
    await this.page.goto('/');
  }

  async enterUsername(username: string) {
    await this.page.getByPlaceholder('Username').fill(username);
  }

  async enterPassword(password: string) {
    await this.page.getByPlaceholder('Password').fill(password);
  }

  async clickLogin() {
    await this.page.getByRole('button', { name: 'Login' }).click();
  }

  async login(username: string, password: string) {
    await this.enterUsername(username);
    await this.enterPassword(password);
    await this.clickLogin();
  }

  async verifyDashboardVisible() {
    await expect(this.page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  }

  async verifyInvalidCredentialsMessage() {
    await expect(this.page.getByText('Invalid credentials')).toBeVisible();
  }

  async verifyRequiredMessage() {
    await expect(this.page.getByText('Required').first()).toBeVisible();
  }
}
