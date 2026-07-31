import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { SparkIcon } from '../../components/ui/Icons';
import { Link } from 'react-router-dom';

export function CertificationInfo() {
  return (
    <MarketingShell>
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold text-fg tracking-tight sm:text-5xl">
            Fluency Portfolios & CEFR Certifications
          </h1>
          <p className="mt-4 text-lead text-fg-muted max-w-2xl mx-auto">
            Traditional testing takes hours and costs hundreds of dollars. SpeakUp certifies your skills continuously as you practice, producing proctored portfolios you can share.
          </p>
        </div>

        {/* Dynamic Estimation Graph Preview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start mb-16">
          <div className="md:col-span-2 flex flex-col gap-6">
            <Card className="glass-panel p-6">
              <h2 className="font-display text-lead font-bold text-fg mb-4">Continuous Recalculation</h2>
              <p className="text-body text-fg-muted mb-4">
                Instead of a single high-stress test, SpeakUp evaluates your speaking latency, grammar correctness, and phoneme matches during daily drills. It continuously calculates your CEFR range (A1 to C2) per skill area.
              </p>
              <div className="space-y-4 mt-6">
                <div>
                  <div className="flex justify-between text-micro text-fg-muted mb-1.5">
                    <span>A1: Foundation Basics</span>
                    <span className="text-mastery font-bold">100% Mastered</span>
                  </div>
                  <div className="h-2 rounded-full bg-elevated overflow-hidden border border-line">
                    <div className="h-full bg-mastery rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-micro text-fg-muted mb-1.5">
                    <span>A2: Simple Dialogues</span>
                    <span className="text-mastery font-bold">100% Mastered</span>
                  </div>
                  <div className="h-2 rounded-full bg-elevated overflow-hidden border border-line">
                    <div className="h-full bg-mastery rounded-full" style={{ width: '100%' }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-micro text-fg-muted mb-1.5">
                    <span>B1: Complex Topics</span>
                    <span className="text-primary font-bold">68% Estimation</span>
                  </div>
                  <div className="h-2 rounded-full bg-elevated overflow-hidden border border-line">
                    <div className="h-full bg-primary rounded-full animate-pulse-glow" style={{ width: '68%' }} />
                  </div>
                </div>
              </div>
            </Card>

            <Card className="glass-panel p-6">
              <h2 className="font-display text-lead font-bold text-fg mb-3">Proctored Assessments</h2>
              <p className="text-body text-fg-muted">
                Need a verified certificate for employment or admissions? Take a 20-minute proctored speaking and writing assessment directly in the app. Using secure browser audio checks and AI grading, we verify identity and generate a cryptographically signed credential.
              </p>
            </Card>
          </div>

          <div className="flex flex-col gap-6">
            <Card className="glass-panel border-primary/20 bg-gradient-to-b from-primary/10 to-transparent p-6 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/20 text-primary mx-auto mb-4">
                <SparkIcon size={24} />
              </span>
              <h3 className="font-display text-lead font-bold text-fg mb-1">Fluency Credential</h3>
              <p className="text-micro text-fg-subtle mb-4">CEFR Level: B2 Upper Intermediate</p>
              
              <div className="bg-elevated/70 border border-line p-4 rounded-card text-left text-micro font-mono text-fg-muted mb-6">
                <div>ISSUER: SPEAKUP INC.</div>
                <div>VERIFIED: TRUE</div>
                <div>HASH: 9a7f...e21c</div>
              </div>

              <Link to="/onboarding" className="w-full">
                <Button block className="glow-primary">
                  Start Your Path
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </div>
    </MarketingShell>
  );
}
