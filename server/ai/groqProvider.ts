import {
  normalizeAdditiveEnhancementsPayload,
  normalizeConsolidatedPayload,
  normalizeInitialAnalysisPayload,
} from './normalizers.ts';
import {
  buildAdditiveEnhanceSystemPrompt,
  buildConsolidatedSystemPrompt,
  buildInitialAnalysisSystemPrompt,
} from './prompts.ts';
import {
  type AIProvider,
  AIProviderError,
  type ConsolidatedOptimizeInput,
  type ConsolidatedOptimizeOutput,
  type InitialAnalysisInput,
  type InitialAnalysisOutput,
  type RegenerateInput,
  type RegenerateOutput,
} from './types.ts';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

// Ranked preferences among Groq's currently active free-tier chat models (validated against live /models list)
const PREFERRED_MODEL_ORDER = [
  'openai/gpt-oss-120b',
  'qwen/qwen3-32b',
  'qwen/qwen3.8-27b',
  'openai/gpt-oss-20b',
  'meta-llama/llama-4-maverick-17b-128e-instruct',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
];

const EXCLUDED_MODEL_PATTERNS = [
  'whisper',
  'tts',
  'orpheus',
  'guard',
  'safeguard',
  'safety',
  'embed',
  'compound',
];

interface CachedModelList {
  models: string[];
  fetchedAt: number;
}

let cachedModels: CachedModelList | null = null;
const MODEL_CACHE_TTL_MS = 10 * 60 * 1000;

function getGroqKey(): string {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key || key === 'MY_GROQ_API_KEY') {
    throw new AIProviderError(
      'GROQ_API_KEY is not configured on the server. Add your Groq API key in Settings > Secrets to use Groq.',
      { statusCode: 503, code: 'PROVIDER_NOT_CONFIGURED' }
    );
  }
  return key;
}

function extractJsonObject(rawContent: string): Record<string, unknown> {
  const trimmed = rawContent.trim();
  try {
    return JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start !== -1 && end > start) {
      const sliced = trimmed.slice(start, end + 1);
      return JSON.parse(sliced) as Record<string, unknown>;
    }
    throw new SyntaxError('No valid JSON object found in Groq response.');
  }
}

export async function discoverActiveGroqModel(apiKey: string): Promise<string> {
  const explicitOverride = process.env.GROQ_MODEL?.trim();
  if (explicitOverride) {
    return explicitOverride;
  }

  const now = Date.now();
  let activeIds: string[] = [];

  if (cachedModels && now - cachedModels.fetchedAt < MODEL_CACHE_TTL_MS) {
    activeIds = cachedModels.models;
  } else {
    const res = await fetch(`${GROQ_BASE_URL}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (res.status === 401 || res.status === 403) {
      throw new AIProviderError(
        'Groq API key was rejected (401/403). Please verify GROQ_API_KEY in server secrets.',
        { statusCode: 401, code: 'PROVIDER_NOT_CONFIGURED' }
      );
    }

    if (!res.ok) {
      throw new AIProviderError(
        `Unable to query Groq active models catalog (HTTP ${res.status}).`,
        { statusCode: 503, code: 'PROVIDER_UNAVAILABLE' }
      );
    }

    const body = (await res.json()) as { data?: { id: string; active?: boolean }[] };
    activeIds = (body.data || [])
      .filter((m) => m.active !== false)
      .map((m) => m.id)
      .filter((id) => !EXCLUDED_MODEL_PATTERNS.some((pat) => id.toLowerCase().includes(pat)));

    if (activeIds.length > 0) {
      cachedModels = { models: activeIds, fetchedAt: now };
    }
  }

  for (const preferred of PREFERRED_MODEL_ORDER) {
    if (activeIds.includes(preferred)) {
      return preferred;
    }
  }

  if (activeIds.length > 0) {
    return activeIds[0];
  }

  throw new AIProviderError(
    'No active text-generation models were returned by the Groq models endpoint for this API key.',
    { statusCode: 503, code: 'PROVIDER_UNAVAILABLE' }
  );
}

interface GroqChatResult {
  json: Record<string, unknown>;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  rate_limit_remaining_requests?: string;
  rate_limit_remaining_tokens?: string;
}

async function callGroqChatJson(
  systemPrompt: string,
  userPrompt: string,
  maxTokens = 2800
): Promise<GroqChatResult> {
  const apiKey = getGroqKey();
  const model = await discoverActiveGroqModel(apiKey);

  // Strictly bounded retries: at most 1 retry for short RPM/TPM burst or transient 5xx/JSON syntax blip.
  // Never retry daily RPD/TPD exhaustion or auth failures.
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let response: Response;
    const isGptOss = model.includes('gpt-oss');
    const isQwen = model.includes('qwen');
    const requestBody: Record<string, unknown> = {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.2,
      max_completion_tokens: Math.max(maxTokens, 4500),
      response_format: { type: 'json_object' },
    };
    if (isGptOss) {
      requestBody.reasoning_effort = 'low';
    } else if (isQwen) {
      requestBody.reasoning_effort = 'none';
    }

    try {
      response = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
      });
    } catch {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      throw new AIProviderError(
        'Network error reaching Groq API. Please check connectivity and try again.',
        { statusCode: 503, code: 'PROVIDER_UNAVAILABLE' }
      );
    }

    const remRequests = response.headers.get('x-ratelimit-remaining-requests') ?? undefined;
    const remTokens = response.headers.get('x-ratelimit-remaining-tokens') ?? undefined;
    const retryAfterRaw = response.headers.get('retry-after');
    const retryAfterSec = retryAfterRaw ? Number(retryAfterRaw) : undefined;

    if (response.status === 401 || response.status === 403) {
      throw new AIProviderError(
        'Groq API key is invalid or unauthorized. Update GROQ_API_KEY in Settings > Secrets.',
        { statusCode: 401, code: 'PROVIDER_NOT_CONFIGURED' }
      );
    }

    if (response.status === 429) {
      const errText = await response.text().catch(() => '');
      const lower = errText.toLowerCase();
      const isDailyQuota =
        remRequests === '0' ||
        lower.includes('per day') ||
        lower.includes('tokens per day') ||
        lower.includes('requests per day') ||
        lower.includes('tpd') ||
        lower.includes('rpd');

      if (isDailyQuota) {
        throw new AIProviderError(
          'Groq free-tier daily quota (requests/tokens per day) has been exhausted. Wait for the daily reset, switch to a shorter input, or configure Gemini as fallback.',
          { statusCode: 429, code: 'GROQ_QUOTA_EXHAUSTED', retryAfterSeconds: retryAfterSec }
        );
      }

      if (attempt < maxAttempts && retryAfterSec !== undefined && retryAfterSec <= 5) {
        await new Promise((r) => setTimeout(r, Math.max(1000, retryAfterSec * 1000)));
        continue;
      }

      throw new AIProviderError(
        `Groq free-tier rate limit reached (per-minute token/request cap).${
          retryAfterSec ? ` Retry in ~${Math.ceil(retryAfterSec)}s.` : ' Please wait a few seconds and try again.'
        }`,
        { statusCode: 429, code: 'GROQ_RATE_LIMIT', retryAfterSeconds: retryAfterSec }
      );
    }

    if (response.status === 413 || response.status === 400) {
      const errBody = await response.text().catch(() => '');
      const lower = errBody.toLowerCase();
      if (lower.includes('context_length') || lower.includes('too large') || response.status === 413) {
        throw new AIProviderError(
          'Resume and job description exceed Groq token limits for a single request. Please shorten older roles or boilerplate.',
          { statusCode: 400, code: 'INPUT_TOO_LARGE' }
        );
      }
      if (lower.includes('decommissioned') || lower.includes('not found')) {
        cachedModels = null;
      }
      throw new AIProviderError(
        'Groq rejected the request format or model selection. Please retry.',
        { statusCode: 400, code: 'INVALID_AI_RESPONSE' }
      );
    }

    if (response.status >= 500) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw new AIProviderError(
        'Groq API is experiencing a temporary outage. Please try again shortly.',
        { statusCode: 503, code: 'PROVIDER_UNAVAILABLE' }
      );
    }

    if (!response.ok) {
      throw new AIProviderError(
        `Unexpected Groq API status (${response.status}). Please retry.`,
        { statusCode: 502, code: 'PROVIDER_UNAVAILABLE' }
      );
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
    };

    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      if (attempt < maxAttempts) continue;
      throw new AIProviderError(
        'Groq returned an empty response. Please try again.',
        { statusCode: 502, code: 'INVALID_AI_RESPONSE' }
      );
    }

    try {
      const parsed = extractJsonObject(content);
      return {
        json: parsed,
        model,
        prompt_tokens: payload.usage?.prompt_tokens ?? 0,
        completion_tokens: payload.usage?.completion_tokens ?? 0,
        total_tokens: payload.usage?.total_tokens ?? 0,
        rate_limit_remaining_requests: remRequests,
        rate_limit_remaining_tokens: remTokens,
      };
    } catch {
      if (attempt < maxAttempts) {
        continue;
      }
      throw new AIProviderError(
        'Groq returned malformed JSON (possibly truncated by token length). Try shortening older resume details and retry.',
        { statusCode: 502, code: 'INVALID_AI_RESPONSE' }
      );
    }
  }

  throw new AIProviderError('Groq request failed after bounded retry.', {
    statusCode: 503,
    code: 'PROVIDER_UNAVAILABLE',
  });
}

// Conservative free-tier reference pool (200,000 TPD on standard Groq free-tier models)
const GROQ_FREE_TPD_REFERENCE = 200000;

export const groqProvider: AIProvider = {
  id: 'groq',

  isConfigured(): boolean {
    const key = process.env.GROQ_API_KEY?.trim();
    return Boolean(key && key !== 'MY_GROQ_API_KEY');
  },

  async analyzeInitial(input: InitialAnalysisInput): Promise<InitialAnalysisOutput> {
    const userPrompt = input.parsedResumeOverride
      ? `REVIEWED_RESUME_JSON: ${JSON.stringify(
          input.parsedResumeOverride
        )}\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`
      : `CONDENSED_RESUME:\n${input.condensedResumeText}\n\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`;

    const groqRes = await callGroqChatJson(buildInitialAnalysisSystemPrompt(), userPrompt, 2400);
    const normalized = normalizeInitialAnalysisPayload(
      groqRes.json,
      input.localWarnings,
      input.parsedResumeOverride
    );

    const estimatedDailyCapacity =
      groqRes.total_tokens > 0
        ? Math.floor(GROQ_FREE_TPD_REFERENCE / groqRes.total_tokens)
        : 0;

    return {
      ...normalized,
      ai_usage: {
        provider: 'groq',
        model: groqRes.model,
        prompt_tokens: groqRes.prompt_tokens,
        completion_tokens: groqRes.completion_tokens,
        total_tokens: groqRes.total_tokens,
        estimated_daily_capacity: estimatedDailyCapacity,
        rate_limit_remaining_requests: groqRes.rate_limit_remaining_requests,
        rate_limit_remaining_tokens: groqRes.rate_limit_remaining_tokens,
      },
    };
  },

  async optimizeConsolidated(
    input: ConsolidatedOptimizeInput
  ): Promise<ConsolidatedOptimizeOutput> {
    const userPrompt = input.parsedResumeOverride
      ? `TEMPLATE: ${input.templateStyle}\nREVIEWED_RESUME_JSON: ${JSON.stringify(
          input.parsedResumeOverride
        )}\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`
      : `TEMPLATE: ${input.templateStyle}\nCONDENSED_RESUME:\n${input.condensedResumeText}\n\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`;

    const groqRes = await callGroqChatJson(buildConsolidatedSystemPrompt(), userPrompt, 3000);
    const normalized = normalizeConsolidatedPayload(
      groqRes.json,
      input.templateStyle,
      input.localWarnings,
      input.parsedResumeOverride
    );

    const estimatedDailyCapacity =
      groqRes.total_tokens > 0
        ? Math.floor(GROQ_FREE_TPD_REFERENCE / groqRes.total_tokens)
        : 0;

    return {
      ...normalized,
      ai_usage: {
        provider: 'groq',
        model: groqRes.model,
        prompt_tokens: groqRes.prompt_tokens,
        completion_tokens: groqRes.completion_tokens,
        total_tokens: groqRes.total_tokens,
        estimated_daily_capacity: estimatedDailyCapacity,
        rate_limit_remaining_requests: groqRes.rate_limit_remaining_requests,
        rate_limit_remaining_tokens: groqRes.rate_limit_remaining_tokens,
      },
    };
  },

  async regenerateWithVerifiedSkills(input: RegenerateInput): Promise<RegenerateOutput> {
    const confirmedSkills = (input.candidate_confirmed_skills || []).filter(
      (s) => s.can_include_in_cv && s.verification_status === 'candidate_confirmed'
    );
    const confirmedTransferables = (input.transferable_skills || []).filter(
      (t) => t.confirmed_by_candidate || t.classification === 'Directly demonstrated'
    );
    const hasNewEvidence =
      confirmedSkills.length > 0 ||
      confirmedTransferables.some(
        (t) => t.confirmed_by_candidate && t.classification !== 'Directly demonstrated'
      ) ||
      Boolean(input.additional_context && input.additional_context.trim().length > 0);

    const compactPayload = {
      template_style: input.template_style,
      parsed_resume: {
        current_title: input.parsed_resume.current_title,
        summary: input.parsed_resume.summary,
        existing_skills: input.parsed_resume.skills.map((s) => s.skill_name),
        experience_roles: input.parsed_resume.experience.map((e) => ({
          id: e.id,
          title: e.title,
          company: e.company,
          existing_bullets: e.bullets,
        })),
      },
      target_job: {
        job_title: input.parsed_job_description.job_title,
        seniority: input.parsed_job_description.seniority,
        mandatory_skills: input.parsed_job_description.mandatory_skills,
        preferred_skills: input.parsed_job_description.preferred_skills,
        important_keywords: input.parsed_job_description.important_keywords,
      },
      original_match: input.original_match,
      confirmed_transferable_skills: confirmedTransferables.map((t) => ({
        skill_name: t.skill_name,
        category: t.skill_category,
        source: t.candidate_source_experience,
      })),
      candidate_confirmed_skills: confirmedSkills.map((s) => ({
        skill_name: s.skill_name,
        category: s.skill_category,
        where_used: s.where_used,
        linked_experience_id: s.linked_experience_id,
        how_used: s.how_used,
        proficiency: s.proficiency,
      })),
      declined_or_missing_skills: input.declined_skills,
      additional_verified_context: input.additional_context || '',
    };

    const groqRes = await callGroqChatJson(
      buildAdditiveEnhanceSystemPrompt(),
      JSON.stringify(compactPayload),
      1800
    );

    const normalized = normalizeAdditiveEnhancementsPayload(groqRes.json, {
      parsed_resume: input.parsed_resume,
      parsed_job_description: input.parsed_job_description,
      original_match: input.original_match,
      confirmed_skills: confirmedSkills,
      confirmed_transferables: confirmedTransferables,
      additional_context: input.additional_context || '',
      hasNewEvidence,
      template_style: input.template_style,
    });

    const estimatedDailyCapacity =
      groqRes.total_tokens > 0
        ? Math.floor(GROQ_FREE_TPD_REFERENCE / groqRes.total_tokens)
        : 0;

    return {
      ...normalized,
      ai_usage: {
        provider: 'groq',
        model: groqRes.model,
        prompt_tokens: groqRes.prompt_tokens,
        completion_tokens: groqRes.completion_tokens,
        total_tokens: groqRes.total_tokens,
        estimated_daily_capacity: estimatedDailyCapacity,
        rate_limit_remaining_requests: groqRes.rate_limit_remaining_requests,
        rate_limit_remaining_tokens: groqRes.rate_limit_remaining_tokens,
      },
    };
  },
};
