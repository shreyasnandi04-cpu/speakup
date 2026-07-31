import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { CheckIcon } from '../../components/ui/Icons';
import { useStore } from '../../store';
import { Link } from 'react-router-dom';

export function Pricing() {
  const onboarded = useStore((s) => s.profile.onboarded);

  const TIERS = [
    {
      name: 'Free Tier',
      price: '$0',
      period: 'forever',
      description: 'Core BKT adaptive path and structured learning drills.',
      features: [
        'Full 50-language catalog access',
        'Daily energy-limited lessons (~15 min)',
        '1 Accent-locked AI partner per language',
        'Standard CEFR progress estimates',
        'Ad-supported experience',
      ],
      cta: onboarded ? 'Current Plan' : 'Get Started',
      variant: 'secondary',
    },
    {
      name: 'SpeakUp Plus',
      price: '$12',
      period: 'per month',
      description: 'Unlock unlimited daily practice and streak protection.',
      features: [
        'Everything in Free',
        'Unlimited daily adaptive learning drills',
        'Completely ad-free experience',
        'Streak protection & recovery tools',
        'Offline review queue downloads',
        'Custom dashboard appearance settings',
      ],
      cta: 'Go Plus',
      variant: 'secondary',
      badge: 'Popular',
    },
    {
      name: 'SpeakUp Pro',
      price: '$28',
      period: 'per month',
      description: 'Advanced live conversation coaching and real-world tools.',
      features: [
        'Everything in Plus',
        'Unlimited AI conversation hours',
        'Access to all 200+ Accented Personas',
        'Shadow Mode Zoom/Meet overlays',
        'Unlimited proctored CEFR certifications',
        'Priority Live Conversation Circles',
        'Distilled local models for offline speaking',
      ],
      cta: 'Go Pro',
      variant: 'primary',
      badge: 'Recommended',
    },
  ];

  return (
    <MarketingShell>
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold text-fg tracking-tight sm:text-5xl">
            Fluency pricing built for speed.
          </h1>
          <p className="mt-4 text-lead text-fg-muted max-w-2xl mx-auto">
            Choose the tier that matches your commitment. Pay only for what accelerates your target language acquisition, without game-like paywalls.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-16">
          {TIERS.map((tier, idx) => (
            <Card
              key={idx}
              className={`glass-panel relative flex flex-col justify-between p-6 ${
                tier.badge === 'Recommended'
                  ? 'border-primary/40 shadow-lg shadow-primary/5 ring-1 ring-primary/20'
                  : ''
              }`}
            >
              {/* Badges */}
              {tier.badge && (
                <div className="absolute top-4 right-4">
                  <span
                    className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full border ${
                      tier.badge === 'Recommended'
                        ? 'bg-primary/20 border-primary/30 text-primary'
                        : 'bg-elevated border-line text-fg-muted'
                    }`}
                  >
                    {tier.badge}
                  </span>
                </div>
              )}

              <div>
                <h3 className="font-display text-lead font-bold text-fg mb-2">{tier.name}</h3>
                <p className="text-label text-fg-muted mb-6 min-h-[40px]">{tier.description}</p>
                
                <div className="flex items-baseline gap-1.5 mb-6 border-b border-line/60 pb-6">
                  <span className="text-display font-bold text-fg">{tier.price}</span>
                  <span className="text-label text-fg-muted">/ {tier.period}</span>
                </div>

                <ul className="space-y-3.5 mb-8">
                  {tier.features.map((feat, fIdx) => (
                    <li key={fIdx} className="flex items-start gap-3">
                      <CheckIcon size={16} className="text-primary shrink-0 mt-0.5" />
                      <span className="text-label text-fg-muted">{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                {onboarded ? (
                  <Link to="/app" className="w-full">
                    <Button variant={tier.variant as any} block className={tier.badge === 'Recommended' ? 'glow-primary' : ''}>
                      {tier.cta}
                    </Button>
                  </Link>
                ) : (
                  <Link to="/onboarding" className="w-full">
                    <Button variant={tier.variant as any} block className={tier.badge === 'Recommended' ? 'glow-primary' : ''}>
                      {tier.cta}
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>

        {/* Corporate/School Banner */}
        <Card className="glass-panel p-8 flex flex-col md:flex-row items-center justify-between gap-6 border-line/60">
          <div>
            <h3 className="font-display text-lead font-bold text-fg mb-1">SpeakUp for Organizations & Schools</h3>
            <p className="text-label text-fg-muted max-w-xl">
              Equip your classroom or workplace with proctored CEFR fluency testing, student path tracking dashboards, and customizable vocabulary packets.
            </p>
          </div>
          <Link to="/about">
            <Button variant="secondary" className="shrink-0">
              Contact Enterprise Sales
            </Button>
          </Link>
        </Card>
      </div>
    </MarketingShell>
  );
}
