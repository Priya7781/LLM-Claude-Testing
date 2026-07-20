# LLM-Assisted Playwright UI Automation Framework

## Application

OrangeHRM Demo Login Page — https://opensource-demo.orangehrmlive.com/

## Main Features

1. Playwright UI automation
2. Page Object Model
3. JSON test data
4. LLM-assisted test case generation
5. LLM-assisted failure analysis
6. LLM-assisted self-healing locator suggestions
7. Markdown report for failed test analysis

## Important Note

The LLM does not execute tests and does not directly update framework code.
It only suggests improvements. QA review is required before applying changes.

```txt
LLM assists.
Playwright executes.
QA reviews.
```

## How It Works

When a Playwright test fails (often due to a locator issue), the framework:

1. Captures the current URL, page title, DOM snapshot, and a screenshot.
2. Builds a prompt describing the failed step, failed locator, and error message.
3. Sends the prompt to the LLM via `askLLM` (see `utils/llmClient.ts`).
4. Writes the LLM's analysis and locator suggestions into `reports/llm-analysis-report.md`.

A QA engineer reviews the report and decides whether to apply the suggested locator fix.

## Project Structure

```txt
tests/            Playwright test specs
pages/             Page Object Model classes
test-data/         JSON test data
utils/             LLM client, failure analyzer, report writer
reports/           Generated Markdown analysis reports
```

## Setup

```bash
npm install
npx playwright install
```

## Running Tests

```bash
npx playwright test
npx playwright show-report
```

## LLM Configuration

`utils/llmClient.ts` calls the Claude API (`claude-opus-4-8`) via the official `@anthropic-ai/sdk`. Copy `.env.example` to `.env` and set your key:

```txt
ANTHROPIC_API_KEY=your_api_key_here
```

If `ANTHROPIC_API_KEY` is not set, `askLLM` logs a notice and returns a fallback analysis so the framework still runs end-to-end without any API key.
