# CLAUDE.md

## Project Goal

Build an **LLM-assisted Playwright UI automation framework** for the OrangeHRM demo login page.

The project should demonstrate how an LLM can support UI automation testing by helping with:

1. Test case generation
2. Failure analysis
3. Self-healing locator suggestions

Important:  
The LLM should **not replace Playwright**. Playwright is responsible for executing UI tests. The LLM is only used as an assistant to generate suggestions, analyze failures, and recommend locator fixes.

---

## Demo Application

Use the OrangeHRM demo application:

```txt
https://opensource-demo.orangehrmlive.com/
```

Valid credentials:

```txt
Username: Admin
Password: admin123
```

---

## Main Use Case

The main use case of this project is:

> When a Playwright test fails due to a locator issue, the framework should collect failure details like failed locator, error message, DOM snapshot, screenshot path, and test step. This information should be passed to the LLM. The LLM should then analyze the current DOM and suggest alternate Playwright locators.

This is called **LLM-assisted self-healing locator suggestion**.

The framework should not blindly update the test code. It should generate suggestions in a report so that a QA engineer can review and apply the correct fix.

---

## Important Concept

Self-healing means:

> Automatically detecting a broken locator and finding a possible new matching locator so that small UI changes do not immediately break automation.

Example:

Old UI:

```html
<button>Login</button>
```

Old locator:

```ts
page.getByRole('button', { name: 'Login' })
```

New UI:

```html
<button>Sign In</button>
```

Suggested healed locator:

```ts
page.getByRole('button', { name: /login|sign in/i })
```

The LLM should suggest this kind of locator improvement.

---

## Tech Stack

Use:

```txt
Playwright
TypeScript
Node.js
Page Object Model
JSON test data
Markdown report generation
LLM prompt files
```

Do not hardcode API keys in the code.

Use `.env` for any future LLM API key.

---

## Expected Folder Structure

Create the project with this structure:

```txt
llm-ui-automation/
│
├── tests/
│   └── login.spec.ts
│
├── pages/
│   └── LoginPage.ts
│
├── test-data/
│   └── loginData.json
│
├── prompts/
│   ├── generateTestCasesPrompt.txt
│   ├── failureAnalysisPrompt.txt
│   └── locatorHealingPrompt.txt
│
├── utils/
│   ├── llmClient.ts
│   ├── failureAnalyzer.ts
│   ├── locatorHealer.ts
│   └── reportWriter.ts
│
├── reports/
│   └── llm-analysis-report.md
│
├── playwright.config.ts
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Step 1: Playwright Configuration

Create `playwright.config.ts`.

Use the OrangeHRM URL as the base URL.

Example:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  timeout: 60000,

  use: {
    baseURL: 'https://opensource-demo.orangehrmlive.com',
    browserName: 'chromium',
    channel: 'chrome',
    headless: false,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'on-first-retry',
  },

  projects: [
    {
      name: 'chrome',
      use: {
        ...devices['Desktop Chrome'],
      },
    },
  ],

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report' }]
  ],
});
```

---

## Step 2: Page Object Model

Create `pages/LoginPage.ts`.

Use stable Playwright locators where possible.

```ts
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
```

---

## Step 3: Test Data

Create `test-data/loginData.json`.

```json
{
  "validUser": {
    "username": "Admin",
    "password": "admin123"
  },
  "invalidUser": {
    "username": "wrongUser",
    "password": "wrongPassword",
    "expectedError": "Invalid credentials"
  },
  "emptyUsername": {
    "username": "",
    "password": "admin123",
    "expectedError": "Required"
  },
  "emptyPassword": {
    "username": "Admin",
    "password": "",
    "expectedError": "Required"
  }
}
```

---

## Step 4: Login Tests

Create `tests/login.spec.ts`.

The tests should cover:

1. Valid login
2. Invalid login
3. Empty username
4. Empty password

Also add failure handling so that if a locator/test fails, failure details are sent to the failure analyzer.

Example:

```ts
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
```

---

## Step 5: LLM Client

Create `utils/llmClient.ts`.

For now, this can be a placeholder. It should not require a real API key initially.

```ts
export async function askLLM(prompt: string): Promise<string> {
  console.log('Prompt sent to LLM:');
  console.log(prompt);

  // Placeholder response for local demo.
  // Later this can be replaced with Claude API or OpenAI API integration.
  return `
LLM Analysis:

Possible Reason:
The test may have failed due to locator change, test data issue, or application delay.

Suggested Action:
1. Verify the current DOM.
2. Check whether the failed locator still matches the element.
3. Try using role-based or placeholder-based locators.
4. Review screenshot and trace file.

Locator Suggestion:
Use a more flexible locator such as:
page.getByRole('button', { name: /login|sign in/i })
`;
}
```

---

## Step 6: Failure Analyzer

Create `utils/failureAnalyzer.ts`.

This utility should:

1. Capture current URL
2. Capture page title
3. Capture DOM snapshot
4. Capture screenshot
5. Build an LLM prompt
6. Call `askLLM`
7. Write the LLM response into a Markdown report

```ts
import { Page, TestInfo } from '@playwright/test';
import { askLLM } from './llmClient';
import { writeReport } from './reportWriter';

type FailureInput = {
  page: Page;
  testInfo: TestInfo;
  error: unknown;
  failedStep: string;
  failedLocator: string;
};

export async function analyzeFailure(input: FailureInput) {
  const { page, testInfo, error, failedStep, failedLocator } = input;

  const currentUrl = page.url();
  const pageTitle = await page.title().catch(() => 'Unable to capture title');

  const screenshotPath = `test-results/${testInfo.title.replace(/\s+/g, '-')}-failure.png`;

  await page.screenshot({
    path: screenshotPath,
    fullPage: true,
  }).catch(() => {
    console.log('Unable to capture screenshot');
  });

  const domSnapshot = await page.locator('body').innerHTML().catch(() => {
    return 'Unable to capture DOM snapshot';
  });

  const errorMessage = error instanceof Error ? error.message : String(error);

  const prompt = `
You are a QA automation failure analysis assistant.

Analyze this Playwright test failure and suggest possible fixes.

Test Name:
${testInfo.title}

Failed Step:
${failedStep}

Failed Locator:
${failedLocator}

Current URL:
${currentUrl}

Page Title:
${pageTitle}

Error Message:
${errorMessage}

DOM Snapshot:
${domSnapshot.substring(0, 5000)}

Provide:
1. Possible reason for failure
2. Whether this is likely a locator issue, test data issue, application issue, or environment issue
3. Suggested debugging steps
4. Suggested Playwright locator fixes if this is a locator issue
5. Short bug summary if this looks like an application defect
`;

  const llmResponse = await askLLM(prompt);

  await writeReport({
    testName: testInfo.title,
    failedStep,
    failedLocator,
    currentUrl,
    screenshotPath,
    errorMessage,
    llmResponse,
  });
}
```

---

## Step 7: Report Writer

Create `utils/reportWriter.ts`.

```ts
import fs from 'fs';
import path from 'path';

type ReportInput = {
  testName: string;
  failedStep: string;
  failedLocator: string;
  currentUrl: string;
  screenshotPath: string;
  errorMessage: string;
  llmResponse: string;
};

export async function writeReport(input: ReportInput) {
  const reportDir = path.join(process.cwd(), 'reports');

  if (!fs.existsSync(reportDir)) {
    fs.mkdirSync(reportDir, { recursive: true });
  }

  const reportPath = path.join(reportDir, 'llm-analysis-report.md');

  const content = `
# LLM Failure Analysis Report

## Test Name

${input.testName}

## Failed Step

${input.failedStep}

## Failed Locator

\\`\\`\\`ts
${input.failedLocator}
\\`\\`\\`

## Current URL

${input.currentUrl}

## Screenshot

${input.screenshotPath}

## Error Message

\\`\\`\\`txt
${input.errorMessage}
\\`\\`\\`

## LLM Analysis

${input.llmResponse}

---
`;

  fs.appendFileSync(reportPath, content);
}
```

---

## Step 8: Locator Healing Prompt

Create `prompts/locatorHealingPrompt.txt`.

```txt
You are a Playwright locator healing assistant.

A locator failed during execution.

Failed locator:
{{failedLocator}}

Error message:
{{errorMessage}}

Failed test step:
{{failedStep}}

Current DOM snippet:
{{domSnippet}}

Suggest 3 alternative Playwright locators.

Rules:
- Prefer getByRole, getByPlaceholder, getByLabel, and getByText.
- Avoid unstable dynamic classes.
- Prefer readable and maintainable locators.
- Explain why each suggested locator may work.
- Do not directly modify the test code.
- Mention that QA review is required before applying the fix.
```

---

## Step 9: Failure Analysis Prompt

Create `prompts/failureAnalysisPrompt.txt`.

```txt
You are a QA automation failure analysis assistant.

Analyze the following Playwright test failure.

Failure details:
{{failureDetails}}

Provide:
1. Possible root cause
2. Failure category:
   - Locator issue
   - Test data issue
   - Application issue
   - Environment issue
   - Timing/synchronization issue
3. Suggested debugging steps
4. Suggested locator fix if applicable
5. Short bug summary if it looks like an application defect
```

---

## Step 10: Test Case Generation Prompt

Create `prompts/generateTestCasesPrompt.txt`.

```txt
You are a QA test design assistant.

Generate UI test scenarios for the OrangeHRM login page.

Page details:
- Username field
- Password field
- Login button
- Forgot password link
- Valid login redirects to Dashboard
- Invalid login shows an error message
- Empty fields show Required validation

Return the output in this format:

Test Scenario:
Test Data:
Expected Result:
Automation Priority:
```

---

## Step 11: Locator Healer Utility

Create `utils/locatorHealer.ts`.

This file can prepare the prompt for locator healing.

```ts
import { askLLM } from './llmClient';

type LocatorHealingInput = {
  failedLocator: string;
  errorMessage: string;
  failedStep: string;
  domSnippet: string;
};

export async function suggestLocatorFix(input: LocatorHealingInput): Promise<string> {
  const prompt = `
You are a Playwright locator healing assistant.

A locator failed during execution.

Failed locator:
${input.failedLocator}

Error message:
${input.errorMessage}

Failed test step:
${input.failedStep}

Current DOM snippet:
${input.domSnippet.substring(0, 5000)}

Suggest 3 alternative Playwright locators.

Rules:
- Prefer getByRole, getByPlaceholder, getByLabel, and getByText.
- Avoid unstable dynamic classes.
- Prefer readable and maintainable locators.
- Explain why each suggested locator may work.
- Do not directly modify the test code.
- Mention that QA review is required before applying the fix.
`;

  return askLLM(prompt);
}
```

---

## Step 12: README Content

Create a `README.md` explaining the project.

The README should explain:

```txt
Project Name:
LLM-Assisted Playwright UI Automation Framework

Application:
OrangeHRM Demo Login Page

Main Features:
1. Playwright UI automation
2. Page Object Model
3. JSON test data
4. LLM-assisted test case generation
5. LLM-assisted failure analysis
6. LLM-assisted self-healing locator suggestions
7. Markdown report for failed test analysis

Important Note:
The LLM does not execute tests and does not directly update framework code.
It only suggests improvements. QA review is required before applying changes.
```

---

## Expected Commands

Use these commands:

```bash
npm install
npx playwright install
npx playwright test
npx playwright show-report
```

---

## .gitignore

Create `.gitignore`.

```txt
node_modules
.env
playwright-report
test-results
reports/llm-analysis-report.md
```

---

## .env.example

Create `.env.example`.

```txt
LLM_API_KEY=your_api_key_here
LLM_PROVIDER=claude
```

---

## How to Explain This Project in Interview

Use this explanation:

```txt
I created an LLM-assisted Playwright UI automation framework for the OrangeHRM login page.

Playwright is responsible for executing the UI tests, while the LLM acts as a QA assistant.

I used the LLM in three areas:
1. To generate test scenarios from login page requirements
2. To analyze Playwright test failures using error messages, DOM snapshot, screenshot path, and failed step
3. To suggest self-healing locator fixes when a locator fails due to UI changes

For self-healing, the framework captures the failed locator and current DOM, sends them to the LLM, and receives alternate Playwright locator suggestions. The framework writes these suggestions into a Markdown report. I intentionally kept QA review before applying any fix because automatic code changes can be risky.
```

---

## Resume Point

Use this resume bullet:

```txt
Designed an LLM-assisted Playwright UI automation framework for OrangeHRM login workflows, enabling AI-based test case generation, failure analysis, and self-healing locator suggestions with QA review before implementation.
```

---

## Important Implementation Rule

Do not make the project look like the LLM is doing everything.

The correct message is:

```txt
LLM assists.
Playwright executes.
QA reviews.
```

This makes the project realistic and interview-friendly.
