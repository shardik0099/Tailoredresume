import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { getActiveProvider, getProviderStatus } from './server/ai/providerRouter.ts';
import { AIProviderError } from './server/ai/types.ts';
import { preparseDocumentsLocally } from './src/utils/localParser.ts';
import { prepareTokenEfficientPayload } from './src/utils/tokenEstimator.ts';
import type { ValidationWarning } from './src/types/resume.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Reject oversized payloads; process strictly in memory with zero permanent storage or content logging
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/provider/status', async (_req, res) => {
    try {
      const status = await getProviderStatus();
      res.json(status);
    } catch {
      res.json({
        primaryProvider: 'groq',
        groqConfigured: false,
        geminiConfigured: false,
        activeGroqModel: null,
      });
    }
  });

  // Fast initial parsing + match scoring + skill gap analysis (independent of CV generation)
  app.post('/api/analyze-initial', async (req, res) => {
    try {
      const {
        resumeText,
        jobDescriptionText,
        parsedResumeOverride,
        provider: requestedProvider,
      } = req.body ?? {};

      if (
        typeof jobDescriptionText !== 'string' ||
        jobDescriptionText.trim().length < 20 ||
        jobDescriptionText.length > 100000
      ) {
        return res.status(400).json({
          error: 'Please provide a valid job description (at least 20 characters).',
          code: 'INVALID_INPUT',
        });
      }

      if (
        !parsedResumeOverride &&
        (typeof resumeText !== 'string' || resumeText.trim().length < 20 || resumeText.length > 150000)
      ) {
        return res.status(400).json({
          error: 'Please provide valid resume content (at least 20 characters).',
          code: 'INVALID_INPUT',
        });
      }

      const preparsed = preparseDocumentsLocally(
        typeof resumeText === 'string' ? resumeText : '',
        jobDescriptionText
      );
      const tokenCheck = prepareTokenEfficientPayload(
        preparsed.condensedResumeText,
        preparsed.condensedJobDescriptionText
      );

      if (tokenCheck.isTooLarge) {
        return res.status(400).json({
          error: tokenCheck.warningMessage,
          code: 'INPUT_TOO_LARGE',
          tokenEstimate: {
            estimatedInputTokens: tokenCheck.estimatedInputTokens,
            safeMaxInputTokens: tokenCheck.safeMaxInputTokens,
          },
        });
      }

      const localWarnings: ValidationWarning[] = [];
      if (tokenCheck.wasCondensed || preparsed.removedNoiseCount > 0) {
        localWarnings.push({
          severity: 'info',
          code: 'LOCAL_BOILERPLATE_TRIMMED',
          message: `Locally stripped boilerplate/redundant lines before calling AI (~${tokenCheck.estimatedInputTokens.toLocaleString()} estimated input tokens).`,
        });
      }

      const aiProvider = getActiveProvider(requestedProvider);
      const result = await aiProvider.analyzeInitial({
        condensedResumeText: tokenCheck.condensedResumeText,
        condensedJobDescriptionText: tokenCheck.condensedJobDescriptionText,
        parsedResumeOverride,
        localWarnings,
      });

      return res.json(result);
    } catch (err: unknown) {
      if (err instanceof AIProviderError) {
        console.warn(`[/api/analyze-initial] Provider notice (${err.code}):`, err.message);
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
        });
      }
      const message = err instanceof Error ? err.message : 'Initial analysis failed.';
      console.error('[/api/analyze-initial] Request failed:', message);
      return res.status(500).json({ error: message });
    }
  });

  // Single consolidated analysis + initial additive CV endpoint
  app.post('/api/optimize', async (req, res) => {
    try {
      const {
        resumeText,
        jobDescriptionText,
        parsedResumeOverride,
        templateStyle,
        provider: requestedProvider,
      } = req.body ?? {};

      if (
        typeof jobDescriptionText !== 'string' ||
        jobDescriptionText.trim().length < 20 ||
        jobDescriptionText.length > 100000
      ) {
        return res.status(400).json({
          error: 'Please provide a valid job description (at least 20 characters).',
          code: 'INVALID_INPUT',
        });
      }

      if (
        !parsedResumeOverride &&
        (typeof resumeText !== 'string' || resumeText.trim().length < 20 || resumeText.length > 150000)
      ) {
        return res.status(400).json({
          error: 'Please provide valid resume content (at least 20 characters).',
          code: 'INVALID_INPUT',
        });
      }

      const preparsed = preparseDocumentsLocally(
        typeof resumeText === 'string' ? resumeText : '',
        jobDescriptionText
      );
      const tokenCheck = prepareTokenEfficientPayload(
        preparsed.condensedResumeText,
        preparsed.condensedJobDescriptionText
      );

      if (tokenCheck.isTooLarge) {
        return res.status(400).json({
          error: tokenCheck.warningMessage,
          code: 'INPUT_TOO_LARGE',
          tokenEstimate: {
            estimatedInputTokens: tokenCheck.estimatedInputTokens,
            safeMaxInputTokens: tokenCheck.safeMaxInputTokens,
          },
        });
      }

      const localWarnings: ValidationWarning[] = [];
      if (tokenCheck.wasCondensed || preparsed.removedNoiseCount > 0) {
        localWarnings.push({
          severity: 'info',
          code: 'LOCAL_BOILERPLATE_TRIMMED',
          message: `Locally stripped boilerplate/redundant lines before calling AI (~${tokenCheck.estimatedInputTokens.toLocaleString()} estimated input tokens).`,
        });
      }

      const allowedTemplates = ['faang', 'modern', 'executive'];
      const safeTemplate = allowedTemplates.includes(templateStyle) ? templateStyle : 'faang';

      const aiProvider = getActiveProvider(requestedProvider);
      const result = await aiProvider.optimizeConsolidated({
        condensedResumeText: tokenCheck.condensedResumeText,
        condensedJobDescriptionText: tokenCheck.condensedJobDescriptionText,
        parsedResumeOverride,
        templateStyle: safeTemplate,
        localWarnings,
      });

      return res.json(result);
    } catch (err: unknown) {
      if (err instanceof AIProviderError) {
        console.warn(`[/api/optimize] Provider notice (${err.code}):`, err.message);
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
        });
      }
      const message = err instanceof Error ? err.message : 'Optimization failed.';
      console.error('[/api/optimize] Request failed:', message);
      return res.status(500).json({ error: message });
    }
  });

  // Additive CV enhancement + updated match scoring endpoint
  const handleAdditiveEnhance = async (req: express.Request, res: express.Response) => {
    try {
      const {
        parsed_resume,
        parsed_job_description,
        original_match,
        transferable_skills,
        candidate_confirmed_skills,
        declined_skills,
        additional_context,
        template_style,
        provider: requestedProvider,
      } = req.body ?? {};

      if (!parsed_resume || !parsed_job_description || !original_match) {
        return res.status(400).json({
          error: 'Missing parsed resume, job description, or original match baseline.',
          code: 'INVALID_INPUT',
        });
      }

      const allowedTemplates = ['faang', 'modern', 'executive'];
      const safeTemplate = allowedTemplates.includes(template_style) ? template_style : 'faang';

      const aiProvider = getActiveProvider(requestedProvider);
      const result = await aiProvider.regenerateWithVerifiedSkills({
        parsed_resume,
        parsed_job_description,
        original_match,
        transferable_skills: Array.isArray(transferable_skills) ? transferable_skills : [],
        candidate_confirmed_skills: Array.isArray(candidate_confirmed_skills)
          ? candidate_confirmed_skills
          : [],
        declined_skills: Array.isArray(declined_skills) ? declined_skills : [],
        additional_context:
          typeof additional_context === 'string' ? additional_context.slice(0, 6000) : '',
        template_style: safeTemplate,
      });

      return res.json(result);
    } catch (err: unknown) {
      if (err instanceof AIProviderError) {
        console.warn(`[${req.path}] Provider notice (${err.code}):`, err.message);
        return res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          retryAfterSeconds: err.retryAfterSeconds,
        });
      }
      const message = err instanceof Error ? err.message : 'Additive CV enhancement failed.';
      console.error(`[${req.path}] Request failed:`, message);
      return res.status(500).json({ error: message });
    }
  };

  app.post('/api/enhance-additive', handleAdditiveEnhance);
  app.post('/api/regenerate', handleAdditiveEnhance);

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResumeMatch AI server listening on port ${PORT}`);
  });
}

startServer();
