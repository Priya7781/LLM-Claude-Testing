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

\`\`\`ts
${input.failedLocator}
\`\`\`

## Current URL

${input.currentUrl}

## Screenshot

${input.screenshotPath}

## Error Message

\`\`\`txt
${input.errorMessage}
\`\`\`

## LLM Analysis

${input.llmResponse}

---
`;

  fs.appendFileSync(reportPath, content);
}
