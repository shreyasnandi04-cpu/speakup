import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function AboutCareers() {
  const CAREERS = [
    {
      title: 'Speech Recognition Specialist',
      team: 'Engineering · AI Core',
      location: 'Remote (US/EU)',
      desc: 'Build out our wav2vec2-style phoneme forced-alignment models and speech synthesis pipelines.',
    },
    {
      title: 'Adaptive Learning Scientist',
      team: 'Science · Engine Group',
      location: 'London, UK / Hybrid',
      desc: 'Refine the Bayesian Knowledge Tracing and FSRS spaced-repetition scheduler algorithms.',
    },
    {
      title: 'Frontend Interaction Engineer',
      team: 'Product · Interface',
      location: 'Remote (Global)',
      desc: 'Craft smooth visual waveform charts and complex animations under low-latency constraints.',
    },
  ];

  return (
    <MarketingShell>
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold text-fg tracking-tight sm:text-5xl">
            Our Mission & Careers
          </h1>
          <p className="mt-4 text-lead text-fg-muted max-w-xl mx-auto">
            We are a team of researchers, engineers, and designers rebuilding language acquisition around cognitive science, not addictive streak timers.
          </p>
        </div>

        {/* Story Section */}
        <section className="mb-16">
          <h2 className="text-title font-bold text-fg mb-4 border-b border-line pb-2">The SpeakUp Story</h2>
          <p className="text-body text-fg-muted leading-relaxed mb-4">
            SpeakUp was founded in 2026 out of frustration with existing gamified language apps. Where other platforms force users into a single linear skill tree designed to maximize daily active user metrics, we believe the fastest way to learn is to speak.
          </p>
          <p className="text-body text-fg-muted leading-relaxed">
            By combining Bayesian Knowledge Tracing with Accent-accurate AI tutors, we give learners the context-rich environment needed for natural cognitive mapping.
          </p>
        </section>

        {/* Open Positions */}
        <section>
          <h2 className="text-title font-bold text-fg mb-6 border-b border-line pb-2">Open Quadrant Directives (Careers)</h2>
          <div className="flex flex-col gap-5">
            {CAREERS.map((job, idx) => (
              <Card key={idx} className="glass-panel p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-micro font-bold text-primary uppercase">{job.team}</span>
                    <span className="text-micro text-fg-subtle">·</span>
                    <span className="text-micro text-fg-muted font-medium">{job.location}</span>
                  </div>
                  <h3 className="font-display text-lead font-bold text-fg mb-1">{job.title}</h3>
                  <p className="text-label text-fg-muted max-w-xl">{job.desc}</p>
                </div>
                <Button variant="secondary" size="sm" className="shrink-0 self-start sm:self-center">
                  Apply Now
                </Button>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </MarketingShell>
  );
}
