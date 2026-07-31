import { motion } from 'framer-motion';
import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Badge } from '../../components/ui/Badge';
import { LANGUAGES } from '../../engine/content';
import { useStore } from '../../store';
import { Link } from 'react-router-dom';

export function LanguagesCatalog() {
  const startLanguage = useStore((s) => s.startLanguage);
  const setProfile = useStore((s) => s.setProfile);
  const onboarded = useStore((s) => s.profile.onboarded);

  // Group languages according to the website plan
  const phase1Codes = ['es', 'fr', 'ja', 'de', 'en', 'zh', 'it', 'ko', 'pt'];
  const phase3Codes = ['sw', 'ca', 'hr', 'sk', 'sl', 'bg', 'sr', 'lt', 'lv', 'et', 'is', 'ga', 'cy', 'af', 'ka'];

  const phase1Langs = LANGUAGES.filter((l) => phase1Codes.includes(l.code));
  const phase3Langs = LANGUAGES.filter((l) => phase3Codes.includes(l.code));
  const phase2Langs = LANGUAGES.filter((l) => !phase1Codes.includes(l.code) && !phase3Codes.includes(l.code));

  const selectLanguage = (code: string) => {
    startLanguage(code);
    setProfile({ targetLang: code, onboarded: true });
  };

  return (
    <MarketingShell>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="text-center mb-16">
          <h1 className="text-4xl font-display font-bold text-fg tracking-tight sm:text-5xl">
            Supported Languages & Catalog
          </h1>
          <p className="mt-4 text-lead text-fg-muted max-w-2xl mx-auto">
            Choose from {LANGUAGES.length} world languages. All paths feature adaptive BKT spacing, accented conversational partners, and visual speech analysis.
          </p>
        </div>

        {/* Phase 1 Group */}
        <section className="mb-16">
          <div className="flex items-center justify-between border-b border-line pb-4 mb-6">
            <div>
              <h2 className="text-title font-bold text-fg">Phase 1: Advanced Launch Set</h2>
              <p className="text-micro text-fg-subtle">High-demand advanced content matching or exceeding standard curricula.</p>
            </div>
            <Badge tone="primary">Advanced Support</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {phase1Langs.map((lang) => (
              <LanguageCard key={lang.code} lang={lang} onSelect={selectLanguage} onboarded={onboarded} />
            ))}
          </div>
        </section>

        {/* Phase 2 Group */}
        <section className="mb-16">
          <div className="flex items-center justify-between border-b border-line pb-4 mb-6">
            <div>
              <h2 className="text-title font-bold text-fg">Phase 2: Global Catalog Parity</h2>
              <p className="text-micro text-fg-subtle">Full catalog coverage for global communication needs.</p>
            </div>
            <Badge>Core Curriculum</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {phase2Langs.map((lang) => (
              <LanguageCard key={lang.code} lang={lang} onSelect={selectLanguage} onboarded={onboarded} />
            ))}
          </div>
        </section>

        {/* Phase 3 Group */}
        <section>
          <div className="flex items-center justify-between border-b border-line pb-4 mb-6">
            <div>
              <h2 className="text-title font-bold text-fg">Phase 3: Specialty, Indigenous & Constructed</h2>
              <p className="text-micro text-fg-subtle">Representing minority, regional, and specialty languages other platforms ignore.</p>
            </div>
            <Badge tone="warn">Specialty Catalog</Badge>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {phase3Langs.map((lang) => (
              <LanguageCard key={lang.code} lang={lang} onSelect={selectLanguage} onboarded={onboarded} />
            ))}
          </div>
        </section>
      </div>
    </MarketingShell>
  );
}

function LanguageCard({
  lang,
  onSelect,
  onboarded,
}: {
  lang: typeof LANGUAGES[0];
  onSelect: (code: string) => void;
  onboarded: boolean;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className="bg-surface/50 border border-line p-4 rounded-card hover:border-primary/50 hover:bg-surface/80 transition-all flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-micro font-bold text-fg-subtle uppercase">{lang.code}</span>
          <span className="text-micro text-fg-subtle">{lang.locale}</span>
        </div>
        <h3 className="font-display text-lead font-semibold text-fg">{lang.nativeName}</h3>
        <p className="text-label text-fg-muted">{lang.name}</p>
      </div>
      
      <div className="mt-4">
        {onboarded ? (
          <Link
            to="/app"
            onClick={() => onSelect(lang.code)}
            className="w-full text-center inline-flex items-center justify-center min-h-[36px] bg-elevated border border-line text-micro font-bold text-fg rounded-pill hover:bg-primary hover:text-on-primary hover:border-transparent transition-colors"
          >
            Switch to {lang.name}
          </Link>
        ) : (
          <Link
            to="/onboarding"
            className="w-full text-center inline-flex items-center justify-center min-h-[36px] bg-elevated border border-line text-micro font-bold text-fg rounded-pill hover:bg-primary/20 hover:border-primary/30 transition-colors"
          >
            Start Learning
          </Link>
        )}
      </div>
    </motion.div>
  );
}
