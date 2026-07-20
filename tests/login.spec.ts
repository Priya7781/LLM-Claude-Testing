import { test } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import loginData from '../test-data/loginData.json';
import { analyzeFailure } from '../utils/failureAnalyzer';

test.describe('OrangeHRM Login Tests', () => {

  test('valid user should login successfully', async ({ page }, testInfo) => {
    const loginPage = new LoginPage(page);

    try {
      await loginPage.openLoginPage();
      await loginPage.login(
        loginData.validUser.username,
        loginData.validUser.password
      );

      await loginPage.verifyDashboardVisible();
    } catch (error) {
      await analyzeFailure({
        page,
        testInfo,
        error,
        failedStep: 'Valid login and dashboard verification',
        failedLocator: "page.getByRole('button', { name: 'Login' })"
      });

      throw error;
    }
  });

  test('invalid user should see error message', async ({ page }, testInfo) => {
    const loginPage = new LoginPage(page);

    try {
      await loginPage.openLoginPage();
      await loginPage.login(
        loginData.invalidUser.username,
        loginData.invalidUser.password
      );

      await loginPage.verifyInvalidCredentialsMessage();
    } catch (error) {
      await analyzeFailure({
        page,
        testInfo,
        error,
        failedStep: 'Invalid login error validation',
        failedLocator: "page.getByText('Invalid credentials')"
      });

      throw error;
    }
  });

  test('empty username should show required error', async ({ page }, testInfo) => {
    const loginPage = new LoginPage(page);

    try {
      await loginPage.openLoginPage();
      await loginPage.enterPassword(loginData.emptyUsername.password);
      await loginPage.clickLogin();

      await loginPage.verifyRequiredMessage();
    } catch (error) {
      await analyzeFailure({
        page,
        testInfo,
        error,
        failedStep: 'Empty username required validation',
        failedLocator: "page.getByText('Required').first()"
      });

      throw error;
    }
  });

  test('empty password should show required error', async ({ page }, testInfo) => {
    const loginPage = new LoginPage(page);

    try {
      await loginPage.openLoginPage();
      await loginPage.enterUsername(loginData.emptyPassword.username);
      await loginPage.clickLogin();

      await loginPage.verifyRequiredMessage();
    } catch (error) {
      await analyzeFailure({
        page,
        testInfo,
        error,
        failedStep: 'Empty password required validation',
        failedLocator: "page.getByText('Required').first()"
      });

      throw error;
    }
  });
});
