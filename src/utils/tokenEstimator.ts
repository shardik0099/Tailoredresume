export interface TokenBudgetEstimate {
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedTotalTokens: number;
  safeMaxInputTokens: number;
  isTooLarge: boolean;
  wasCondensed: boolean;
  condensedResumeText: string;
  condensedJobDescriptionText: string;
  warningMessage: string | null;
}

// Conservative 4-chars-per-token approximation for English text + JSON prompt overhead
export function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

// Groq free-tier general chat models typically enforce ~8,000 TPM and ~200,000 TPD.
// Keep single-request input <= 4,200 tokens so input + ~1,800 output fits safely inside 1 minute's TPM window.
const SYSTEM_PROMPT_OVERHEAD_TOKENS = 750;
const EXPECTED_OUTPUT_TOKENS = 1800;
const SAFE_MAX_INPUT_TOKENS = 4200;

export function prepareTokenEfficientPayload(
  condensedResumeText: string,
  condensedJobDescriptionText: string
): TokenBudgetEstimate {
  let resume = condensedResumeText.trim();
  let jd = condensedJobDescriptionText.trim();
  let wasCondensed = false;

  const computeInput = (r: string, j: string) =>
    SYSTEM_PROMPT_OVERHEAD_TOKENS + estimateTokens(r) + estimateTokens(j);

  let estimatedInputTokens = computeInput(resume, jd);

  // If moderately over budget, aggressively trim trailing JD company-marketing lines or duplicate blanks
  if (estimatedInputTokens > SAFE_MAX_INPUT_TOKENS) {
    const jdLines = jd.split('\n').filter((l) => l.length > 2);
    if (jdLines.length > 30) {
      // Keep top 45 most information-dense lines (requirements & responsibilities)
      jd = jdLines.slice(0, 45).join('\n');
      wasCondensed = true;
    }
    const resumeLines = resume.split('\n').filter((l) => l.length > 2);
    if (computeInput(resume, jd) > SAFE_MAX_INPUT_TOKENS && resumeLines.length > 65) {
      resume = resumeLines.slice(0, 65).join('\n');
      wasCondensed = true;
    }
    estimatedInputTokens = computeInput(resume, jd);
  }

  const isTooLarge = estimatedInputTokens > SAFE_MAX_INPUT_TOKENS + 600;
  const estimatedTotalTokens = estimatedInputTokens + EXPECTED_OUTPUT_TOKENS;

  let warningMessage: string | null = null;
  if (isTooLarge) {
    warningMessage = `Input is ~${estimatedInputTokens.toLocaleString()} tokens, which risks exceeding Groq's free-tier per-minute token limit (~8,000 TPM including output). Please shorten older unrelated roles or non-essential job description paragraphs.`;
  } else if (wasCondensed) {
    warningMessage =
      'Long boilerplate sections were trimmed locally before sending to stay within free-tier token limits.';
  }

  return {
    estimatedInputTokens,
    estimatedOutputTokens: EXPECTED_OUTPUT_TOKENS,
    estimatedTotalTokens,
    safeMaxInputTokens: SAFE_MAX_INPUT_TOKENS,
    isTooLarge,
    wasCondensed,
    condensedResumeText: resume,
    condensedJobDescriptionText: jd,
    warningMessage,
  };
}
