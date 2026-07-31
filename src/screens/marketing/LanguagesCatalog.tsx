import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MarketingShell } from '../../components/marketing/MarketingShell';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ArrowRightIcon, CheckIcon, SparkIcon } from '../../components/ui/Icons';
import { LANGUAGES, VOCAB } from '../../engine/content';
import { cn } from '../../lib/cn';
import { useStore } from '../../store';

/** Languages with a real, multi-level course (enough vocab to teach). */
const FULL_COURSE_MIN_WORDS = 40;

export function LanguagesCatalog() {
  const navigate = useNavigate();
  const startLanguage = useStore((s) => s.startLanguage);
  const setProfile = useStore((s) => s.setProfile);
  const onboarded = useStore((s) => s.profile.onboarded);
  const targetLang = useStore((s) => s.profile.targetLang);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>(targetLang || 'es');
  const boxRef = useRef<HTMLDivElement>(null);

  /** Word count per language — drives the "Full course" vs "Starter" tag. */
  const wordCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const v of VOCAB) {
      const code = v.skillId.split('.')[0];
      counts[code] = (counts[code] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = LANGUAGES.map((l) => ({ ...l, words: wordCounts[l.code] ?? 0 }));
    // Full courses first, then by word count — the ones worth starting float up.
    rows.sort((a, b) => b.words - a.words);
    if (!q) return rows;
    return rows.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.includes(q),
    );
  }, [query, wordCounts]);

  const chosen = LANGUAGES.find((l) => l.code === selected) ?? LANGUAGES[0];
  const chosenWords = wordCounts[selected] ?? 0;

  const go = () => {
    if (onboarded) {
      startLanguage(selected);
      setProfile({ targetLang: selected });
      navigate('/app');
    } else {
      startLanguage(selected);
      setProfile({ targetLang: selected });
      navigate('/onboarding');
    }
  };

  return (
    <MarketingShell>
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-display font-bold tracking-tight text-fg sm:text-5xl">
            Supported Languages
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lead text-fg-muted">
            {LANGUAGES.length} languages, all with adaptive spacing and speech practice. Pick one to
            begin — Spanish and German have the full multi-level course today.
          </p>
        </div>

        {/* ── Dropdown ── */}
        <div ref={boxRef} className="relative mx-auto max-w-md">
          <label className="mb-1.5 block text-micro font-semibold uppercase tracking-widest text-fg-subtle">
            Choose a language
          </label>

          <button
            onClick={() => setOpen((o) => !o)}
            aria-haspopup="listbox"
            aria-expanded={open}
            className="flex w-full items-center justify-between gap-3 rounded-card bg-elevated px-4 py-3 text-left hairline transition-colors hover:border-line-strong"
          >
            <span className="flex items-center gap-3">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/12 text-micro font-bold uppercase text-primary">
                {chosen.code}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lead font-semibold text-fg">
                  {chosen.nativeName}
                </span>
                <span className="block text-micro text-fg-subtle">{chosen.name}</span>
              </span>
            </span>
            <span className="flex items-center gap-2">
              {chosenWords >= FULL_COURSE_MIN_WORDS ? (
                <Badge tone="mastery">Full course</Badge>
              ) : (
                <Badge>Starter</Badge>
              )}
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className={cn('text-fg-subtle transition-transform', open && 'rotate-180')}
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="glass-modal absolute z-20 mt-2 w-full overflow-hidden rounded-card"
                role="listbox"
              >
                <div className="p-2">
                  <input
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search 50 languages…"
                    className="w-full rounded-lg bg-bg px-3 py-2 text-body text-fg outline-none hairline placeholder:text-fg-subtle focus-visible:border-primary"
                  />
                </div>

                <ul className="max-h-72 overflow-y-auto p-1.5">
                  {filtered.map((l) => {
                    const full = l.words >= FULL_COURSE_MIN_WORDS;
                    const isSel = l.code === selected;
                    return (
                      <li key={l.code}>
                        <button
                          role="option"
                          aria-selected={isSel}
                          onClick={() => {
                            setSelected(l.code);
                            setOpen(false);
                            setQuery('');
                          }}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors',
                            isSel ? 'bg-primary/12' : 'hover:bg-elevated',
                          )}
                        >
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-bg text-micro font-bold uppercase text-fg-subtle">
                            {l.code}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-label font-medium text-fg">
                              {l.nativeName}
                              <span className="ml-2 text-micro font-normal text-fg-subtle">
                                {l.name}
                              </span>
                            </span>
                          </span>
                          {full && (
                            <span className="flex items-center gap-1 text-micro font-semibold text-mastery">
                              <SparkIcon size={12} />
                              Full
                            </span>
                          )}
                          {isSel && <CheckIcon size={16} className="text-primary" />}
                        </button>
                      </li>
                    );
                  })}
                  {filtered.length === 0 && (
                    <li className="px-3 py-6 text-center text-label text-fg-muted">
                      No language matches “{query}”.
                    </li>
                  )}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>

          <Button block size="lg" className="mt-4" onClick={go} icon={<ArrowRightIcon size={18} />}>
            {onboarded ? `Switch to ${chosen.name}` : `Start ${chosen.name}`}
          </Button>

          {chosenWords < FULL_COURSE_MIN_WORDS && (
            <p className="mt-3 text-center text-micro text-fg-subtle">
              {chosen.name} is a starter course — a few words to try the format. Spanish and German
              are the complete ones.
            </p>
          )}
        </div>
      </div>
    </MarketingShell>
  );
}
