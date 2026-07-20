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

  // This function only assists diagnosis; it must never throw, or it would
  // replace the original test failure with an unrelated analyzer error.
  try {
    const currentUrl = page.url();
    const pageTitle = await page.title().catch(() => 'Unable to capture title');

    const screenshotPath = testInfo.outputPath('failure.png');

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
  } catch (analysisError) {
    console.error('LLM failure analysis itself failed (original test failure is unaffected):', analysisError);
  }
}
