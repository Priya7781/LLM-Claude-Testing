import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';

const FALLBACK_RESPONSE = `
LLM Analysis (fallback - ANTHROPIC_API_KEY not configured):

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

export async function askLLM(prompt: string): Promise<string> {
  console.log('Prompt sent to LLM:');
  console.log(prompt);

  if (!process.env.ANTHROPIC_API_KEY) {
    console.log('ANTHROPIC_API_KEY not set - returning fallback analysis.');
    return FALLBACK_RESPONSE;
  }

  const client = new Anthropic();

  const response = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  });

  const textBlock = response.content.find((block) => block.type === 'text');
  return textBlock?.text ?? FALLBACK_RESPONSE;
}
