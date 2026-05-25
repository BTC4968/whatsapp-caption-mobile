import type {WaCapConfig} from '../types/config';
import {loadGroqApiKey} from './configStore';

export async function polishPhrase(
  text: string,
  config: WaCapConfig,
): Promise<string> {
  const apiKey = await loadGroqApiKey();
  if (!config.groq_enabled || !apiKey?.trim() || !text.trim()) {
    return text;
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey.trim()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.groq_model,
      temperature: 0.2,
      max_tokens: 256,
      messages: [
        {
          role: 'system',
          content:
            'Fix punctuation and obvious speech-to-text errors. Return only the corrected sentence, no quotes or commentary.',
        },
        {role: 'user', content: text},
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`Groq error ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{message?: {content?: string}}>;
  };
  const polished = data.choices?.[0]?.message?.content?.trim();
  return polished || text;
}
