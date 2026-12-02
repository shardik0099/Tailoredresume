import { GoogleGenAI, ThinkingLevel } from '@google/genai';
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

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new AIProviderError(
      'GEMINI_API_KEY is not configured on the server.',
      { statusCode: 503, code: 'PROVIDER_NOT_CONFIGURED' }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function runGeminiJson(
  systemInstruction: string,
  userContent: string
): Promise<{
  json: Record<string, unknown>;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
}> {
  const ai = getGeminiClient();
  const model = 'gemini-4-hydrogen';

  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userContent,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const rawText = (response.text ?? '{}').trim();
      const json = JSON.parse(rawText) as Record<string, unknown>;
      const usage = response.usageMetadata;
      return {
        json,
        promptTokens: usage?.promptTokenCount ?? 0,
        completionTokens: usage?.candidatesTokenCount ?? 0,
        totalTokens: usage?.totalTokenCount ?? 0,
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient =
        msg.includes('503') || msg.includes('UNAVAILABLE') || err instanceof SyntaxError;
      if (isTransient && attempt < 2) {
        await new Promise((r) => setTimeout(r, 800));
        continue;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        throw new AIProviderError(
          'Optional Gemini provider quota exhausted. Please wait or switch back to Groq.',
          { statusCode: 429, code: 'PROVIDER_QUOTA_EXHAUSTED' }
        );
      }
      if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
        throw new AIProviderError(
          'Optional Gemini provider is experiencing high demand. Please retry shortly.',
          { statusCode: 503, code: 'PROVIDER_UNAVAILABLE' }
        );
      }
      throw new AIProviderError(
        'Optional Gemini provider returned an error or invalid JSON.',
        { statusCode: 502, code: 'INVALID_AI_RESPONSE' }
      );
    }
  }

  throw new AIProviderError('Gemini request failed.', {
    statusCode: 503,
    code: 'PROVIDER_UNAVAILABLE',
  });
}

export const geminiProvider: AIProvider = {
  id: 'gemini',

  isConfigured(): boolean {
    const key = process.env.GEMINI_API_KEY?.trim();
    return Boolean(key && key !== 'MY_GEMINI_API_KEY');
  },

  async analyzeInitial(input: InitialAnalysisInput): Promise<InitialAnalysisOutput> {
    const userPrompt = input.parsedResumeOverride
      ? `REVIEWED_RESUME_JSON: ${JSON.stringify(
          input.parsedResumeOverride
        )}\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`
      : `CONDENSED_RESUME:\n${input.condensedResumeText}\n\nCONDENSED_JD:\n${input.condensedJobDescriptionText}`;

    const res = await runGeminiJson(buildInitialAnalysisSystemPrompt(), userPrompt);
    const normalized = normalizeInitialAnalysisPayload(
      res.json,
      input.localWarnings,
      input.parsedResumeOverride
    );

    return {
      ...normalized,
      ai_usage: {
        provider: 'gemini',
        model: 'gemini-4-hydrogen',
        prompt_tokens: res.promptTokens,
        completion_tokens: res.completionTokens,
        total_tokens: res.totalTokens,
        estimated_daily_capacity: 0,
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

    const res = await runGeminiJson(buildConsolidatedSystemPrompt(), userPrompt);
    const normalized = normalizeConsolidatedPayload(
      res.json,
      input.templateStyle,
      input.localWarnings,
      input.parsedResumeOverride
    );

    return {
      ...normalized,
      ai_usage: {
        provider: 'gemini',
        model: 'gemini-4-hydrogen',
        prompt_tokens: res.promptTokens,
        completion_tokens: res.completionTokens,
        total_tokens: res.totalTokens,
        estimated_daily_capacity: 0,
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
      confirmed_transferable_skills: confirmedTransferables,
      candidate_confirmed_skills: confirmedSkills,
      declined_or_missing_skills: input.declined_skills,
      additional_verified_context: input.additional_context || '',
    };

    const res = await runGeminiJson(buildAdditiveEnhanceSystemPrompt(), JSON.stringify(compactPayload));
    const normalized = normalizeAdditiveEnhancementsPayload(res.json, {
      parsed_resume: input.parsed_resume,
      parsed_job_description: input.parsed_job_description,
      original_match: input.original_match,
      confirmed_skills: confirmedSkills,
      confirmed_transferables: confirmedTransferables,
      additional_context: input.additional_context || '',
      hasNewEvidence,
      template_style: input.template_style,
    });

    return {
      ...normalized,
      ai_usage: {
        provider: 'gemini',
        model: 'gemini-4-hydrogen',
        prompt_tokens: res.promptTokens,
        completion_tokens: res.completionTokens,
        total_tokens: res.totalTokens,
        estimated_daily_capacity: 0,
      },
    };
  },
};
