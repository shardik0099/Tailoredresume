import { geminiProvider } from './geminiProvider.ts';
import { discoverActiveGroqModel, groqProvider } from './groqProvider.ts';
import { type AIProvider, type AIProviderId, AIProviderError } from './types.ts';

export function getActiveProvider(requested?: unknown): AIProvider {
  const envDefault: AIProviderId =
    process.env.AI_PROVIDER?.toLowerCase() === 'gemini' ? 'gemini' : 'groq';

  const selected: AIProviderId =
    requested === 'gemini' || requested === 'groq' ? requested : envDefault;

  if (selected === 'gemini') {
    if (geminiProvider.isConfigured()) {
      return geminiProvider;
    }
    if (groqProvider.isConfigured()) {
      return groqProvider;
    }
    throw new AIProviderError(
      'No AI API key is configured on the server. Add GROQ_API_KEY (recommended) or GEMINI_API_KEY in Settings > Secrets.',
      { statusCode: 503, code: 'PROVIDER_NOT_CONFIGURED' }
    );
  }

  // Primary provider is Groq when GROQ_API_KEY is configured
  if (groqProvider.isConfigured()) {
    return groqProvider;
  }

  // Automatic seamless fallback to already-configured Gemini key if GROQ_API_KEY has not been added yet
  if (geminiProvider.isConfigured()) {
    return geminiProvider;
  }

  throw new AIProviderError(
    'Groq API key is missing. Add GROQ_API_KEY in Settings > Secrets (or server .env) to run optimizations.',
    { statusCode: 503, code: 'PROVIDER_NOT_CONFIGURED' }
  );
}

export async function getProviderStatus() {
  const groqConfigured = groqProvider.isConfigured();
  const geminiConfigured = geminiProvider.isConfigured();
  const envDefault: AIProviderId =
    process.env.AI_PROVIDER?.toLowerCase() === 'gemini' ? 'gemini' : 'groq';

  const effectivePrimary: AIProviderId =
    envDefault === 'gemini' && geminiConfigured
      ? 'gemini'
      : groqConfigured
        ? 'groq'
        : geminiConfigured
          ? 'gemini'
          : 'groq';

  let activeGroqModel: string | null = null;
  if (groqConfigured && process.env.GROQ_API_KEY) {
    try {
      activeGroqModel = await discoverActiveGroqModel(process.env.GROQ_API_KEY.trim());
    } catch {
      activeGroqModel = process.env.GROQ_MODEL?.trim() || null;
    }
  }

  return {
    primaryProvider: effectivePrimary,
    groqConfigured,
    geminiConfigured,
    activeGroqModel,
  };
}
