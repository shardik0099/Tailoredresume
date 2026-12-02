import { ArrowRight, Check, FileCode2, FileText, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import { SAMPLE_SCENARIOS, type SampleScenario } from '../data/samples.ts';

interface LandingPageProps {
  onStartWorkspace: () => void;
  onLoadSample: (sample: SampleScenario) => void;
}

export function LandingPage({ onStartWorkspace, onLoadSample }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ResumeMatch AI
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#workflow" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#transferable" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Skills Mapping
            </a>
            <a href="#templates" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Templates
            </a>
            <a href="#privacy" className="hover:text-slate-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Privacy
            </a>
          </nav>

          <button
            type="button"
            onClick={onStartWorkspace}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Tailoring
          </button>
        </div>
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-16 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <p className="text-xs font-medium text-slate-500 tracking-wide mb-4">
                Transferable Skills Mapping · Verified Matching · FAANG-Style LaTeX & DOCX
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 mb-6"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)', lineHeight: 1.08, textWrap: 'balance' }}
              >
                Tailor your CV to the role without inventing experience
              </h1>
              <p className="text-base md:text-lg text-slate-600 leading-relaxed max-w-2xl mb-8">
                Upload your resume and a target job description. ResumeMatch AI maps genuine transferable capabilities, asks you to verify undocumented skills before using them, and writes clear, natural bullet points grounded strictly in your real work.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartWorkspace}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1E40AF] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Upload Resume & Job Description
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#samples"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Try a Career Transition Example
                </a>
              </div>
            </div>

            {/* Mechanism-to-Outcome Live Transformation Comparison */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                  <span className="text-sm font-semibold text-slate-900">Natural Writing Comparison</span>
                  <span className="text-xs text-slate-500">Evidence-Checked</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">Original Resume Bullet</p>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      "Responsible for preparing reports and coordinating with different teams."
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-medium text-red-700 mb-1">Avoided Generic AI Cliché</p>
                    <p className="text-sm text-slate-400 line-through leading-relaxed">
                      "Spearheaded cross-functional strategic initiatives to revolutionize operational reporting."
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-medium text-emerald-700 mb-1">
                      ResumeMatch AI Output · Grounded & Natural
                    </p>
                    <p className="text-sm text-slate-900 font-medium leading-relaxed">
                      "Prepared weekly operational reports and coordinated with internal teams to resolve reporting discrepancies and support daily business reviews."
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Zero fabricated metrics</span>
                <span>·</span>
                <span>Verified skills only</span>
                <span>·</span>
                <span>Compilable LaTeX</span>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Grid */}
        <section id="workflow" className="border-t border-slate-200 bg-white py-16">
          <div className="max-w-6xl mx-auto px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-slate-900 mb-3">
                Built around candidate verification, not automated guesswork
              </h2>
              <p className="text-base text-slate-600">
                Every stage keeps you in control of what belongs on your CV and explains exactly why your match score moves.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2 bg-[#FAFAFA] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500 mb-2">01. Transferable Skills Mapping</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  Translate real day-to-day responsibilities across industries
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Instead of matching only literal keywords, the engine analyzes your previous titles, reporting workflows, stakeholder handoffs, coaching, and tools—classifying each capability as directly demonstrated, strongly transferable, potentially transferable, or unsupported.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-sm">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Observed Resume Work</p>
                    <p className="font-medium text-slate-900">Recruitment Lead · KPI tracking & intake SOPs</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Mapped Target Capability</p>
                    <p className="font-medium text-[#1E40AF]">Operations Analyst · Process monitoring & reporting</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#FAFAFA] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500 mb-2">02. Additional Skills Discovery</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  Confirm undocumented skills before inclusion
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Review missing or implied JD requirements one by one. Verify where and how recently you used a skill, mark it as planning to learn, or exclude it cleanly without inflating past job bullets.
                </p>
              </div>

              <div id="transferable" className="bg-[#FAFAFA] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500 mb-2">03. Transparent 100-Point Scoring</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  Auditable baseline vs. tailored score
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Weighted across Required Skills (30%), Experience (25%), Keywords (20%), Qualifications (15%), and Seniority (10%). Rewording alone never raises the score.
                </p>
              </div>

              <div id="templates" className="md:col-span-2 bg-[#FAFAFA] border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-medium text-slate-500 mb-2">04. Live Editor, Templates & Export</p>
                <h3 className="font-display text-lg font-semibold text-slate-900 mb-2">
                  Side-by-side comparison with PDF, DOCX, and compilable LaTeX
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">
                  Compare your original resume against the tailored CV, switch between FAANG / Big Tech, Modern Professional, and Executive templates, refine any bullet inline, and download print-ready PDF, editable DOCX, or complete `.tex` source.
                </p>
                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-600 pt-3 border-t border-slate-200">
                  <span className="inline-flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-slate-500" /> Client-side PDF & DOCX parsing</span>
                  <span className="inline-flex items-center gap-1.5"><SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" /> Live inline CV editor</span>
                  <span className="inline-flex items-center gap-1.5"><FileCode2 className="w-3.5 h-3.5 text-slate-500" /> Live-synced LaTeX source</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Sample Scenarios */}
        <section id="samples" className="max-w-6xl mx-auto px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 mb-2">
                Test with a realistic career transition
              </h2>
              <p className="text-sm text-slate-600">
                Load a complete sample resume and job description straight into the workspace to inspect parsing, transferable mapping, and verification.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SAMPLE_SCENARIOS.map((sample) => (
              <div
                key={sample.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900 mb-2">
                    {sample.label}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-6">
                    {sample.transitionNote}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadSample(sample)}
                  className="w-full py-2.5 px-4 text-sm font-medium text-slate-900 bg-[#FAFAFA] hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Load Example in Workspace
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy Notice */}
        <section id="privacy" className="border-t border-slate-200 bg-white py-12">
          <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4 max-w-2xl">
              <ShieldCheck className="w-6 h-6 text-[#1E40AF] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 mb-1">
                  Stateless processing with zero permanent storage
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  PDF and DOCX files are parsed locally inside your browser. Your text is sent only over this app's server API for Gemini analysis during your active session, is never saved to a database or logged, and can be wiped anytime with Clear All Data.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                <Check className="w-4 h-4 text-emerald-600" /> No account required
              </span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-[#FAFAFA] py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>ResumeMatch AI · Evidence-Based Career & CV Optimization</span>
          <span>Scores are estimated compatibility checks, not guaranteed ATS outcomes.</span>
        </div>
      </footer>
    </div>
  );
}
