import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Card } from '../../components/ui/Card';
import { SparkIcon } from '../../components/ui/Icons';

export function HowItCompares() {
  const COMPARISONS = [
    {
      feature: 'Learning Structure',
      duolingo: 'Fixed linear skill-tree; progress bound to streak score & XP grind.',
      speakup: 'Mastery-based adaptive engine. Personalized path re-sequences after every response.',
      winner: 'speakup',
    },
    {
      feature: 'Practice Limitations',
      duolingo: 'Hearts/energy cap restricts free learning (~15–20 minutes daily limit).',
      speakup: 'Unlimited adaptive review drills. Smarter pacing without heart limits.',
      winner: 'speakup',
    },
    {
      feature: 'Conversational AI',
      duolingo: 'Single persona ("Lily"). Video calls/roleplay limited to 5–8 languages.',
      speakup: 'Multiple distinct AI partners with local accents and speeds in all languages.',
      winner: 'speakup',
    },
    {
      feature: 'Speech Analysis',
      duolingo: 'General speech-to-text; reads out a single correctness score.',
      speakup: 'Phoneme-level forced-alignment feedback. Waveform segments showing sound accuracy.',
      winner: 'speakup',
    },
    {
      feature: 'Shadow Mode Extension',
      duolingo: 'No external integration; practice is strictly confined inside the application.',
      speakup: 'Browser/mobile overlay for real Zoom/Meet calls to translate and log flashcards.',
      winner: 'speakup',
    },
    {
      feature: 'Practice Content',
      duolingo: 'Static, pre-written standard Stories and exercises.',
      speakup: 'Auto-leveled real-world daily news and podcasts graded dynamically to your level.',
      winner: 'speakup',
    },
    {
      feature: 'Fluency Credentials',
      duolingo: 'No certificates inside the core app (separate Duolingo English Test only).',
      speakup: 'CEFR-aligned portfolio and speaking assessments certified for every language.',
      winner: 'speakup',
    },
    {
      feature: 'Multi-Language Sync',
      duolingo: 'Each language is taught completely independently from scratch.',
      speakup: 'Cross-language transfer. Grammar/vocab is compressed if related languages are known.',
      winner: 'speakup',
    },
  ];

  return (
    <MarketingShell>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold text-fg tracking-tight sm:text-5xl">
            How SpeakUp Compares
          </h1>
          <p className="mt-4 text-lead text-fg-muted max-w-2xl mx-auto">
            Traditional apps wrap decade-old gamified drills with a thin layer of AI. We designed SpeakUp from the ground up to place real speech at the center of the engine.
          </p>
        </div>

        {/* Comparison Table */}
        <div className="overflow-x-auto rounded-panel border border-line bg-surface/30 backdrop-blur-md mb-16">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-elevated/50">
                <th className="p-4 sm:p-5 text-label font-bold text-fg">Feature Area</th>
                <th className="p-4 sm:p-5 text-label font-bold text-fg-muted">Duolingo Today (2026)</th>
                <th className="p-4 sm:p-5 text-label font-bold text-primary flex items-center gap-1.5">
                  <SparkIcon size={16} /> SpeakUp
                </th>
              </tr>
            </thead>
            <tbody>
              {COMPARISONS.map((row, idx) => (
                <tr key={idx} className="border-b border-line/60 hover:bg-elevated/20 transition-colors">
                  <td className="p-4 sm:p-5 font-display text-body font-bold text-fg max-w-[200px]">{row.feature}</td>
                  <td className="p-4 sm:p-5 text-label text-fg-subtle line-clamp-3 sm:line-clamp-none">{row.duolingo}</td>
                  <td className="p-4 sm:p-5 text-label text-fg font-medium bg-primary/5">
                    <div className="flex flex-col gap-1.5">
                      <span>{row.speakup}</span>
                      {row.winner === 'speakup' && (
                        <div className="inline-flex">
                          <span className="text-[10px] uppercase font-bold text-mastery bg-mastery/10 px-2 py-0.5 rounded-full border border-mastery/20">
                            Superior Approach
                          </span>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Focus Breakdown Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <Card className="glass-panel p-6">
            <h3 className="font-display text-lead font-bold text-fg mb-3">Adaptive Bayesian Knowledge Tracing</h3>
            <p className="text-body text-fg-muted">
              Instead of tracking XP numbers and streak freezes, SpeakUp maps your progress with a live cognitive graph. If you make a mistake, our system doesn&apos;t penalize you with a hearts system—it adjusts the complexity of the next sentences dynamically so you stay in the flow zone.
            </p>
          </Card>

          <Card className="glass-panel p-6">
            <h3 className="font-display text-lead font-bold text-fg mb-3">Confidence-Aware Pacing</h3>
            <p className="text-body text-fg-muted">
              We monitor behavioral signals like response latencies and typing correction counts to measure hesitation. This allows the system to ease the pacing without needing camera access or intrusive biometric scanning, ensuring your language learning is entirely private.
            </p>
          </Card>
        </div>
      </div>
    </MarketingShell>
  );
}
