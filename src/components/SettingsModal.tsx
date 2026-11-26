import { motion } from 'framer-motion';
import { useEscape } from '../lib/useEscape';
import { notify } from '../lib/notify';
import { useState } from 'react';
import { LANGUAGES } from '../engine/content';
import { clearClips } from '../lib/portfolio';
import { setSoundEnabled, soundEnabled } from '../lib/audio';
import { useStore } from '../store';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { AlertIcon, CloseIcon, MoonIcon, SparkIcon, SunIcon, UserIcon } from './ui/Icons';

type SettingsModalProps = {
  isOpen: boolean;
  onClose: () => void;
};

const GOALS = [
  { min: 5, label: '5 min' },
  { min: 15, label: '15 min' },
  { min: 30, label: '30 min' },
  { min: 60, label: '60 min' },
];

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  useEscape(onClose, isOpen);
  const profile = useStore((s) => s.profile);
  const setProfile = useStore((s) => s.setProfile);
  const theme = useStore((s) => s.theme);
  const toggleTheme = useStore((s) => s.toggleTheme);
  const resetProgress = useStore((s) => s.reset);

  const [tempName, setTempName] = useState(profile.name);
  const [tempGoal, setTempGoal] = useState(profile.dailyGoalMin);
  const [sfx, setSfx] = useState(soundEnabled());
  const [tempNativeLang, setTempNativeLang] = useState(profile.nativeLang);
  const [copied, setCopied] = useState(false);
  const [voiceDeleted, setVoiceDeleted] = useState(false);

  if (!isOpen) return null;

  const handleSave = () => {
    setProfile({ name: tempName.trim(), dailyGoalMin: tempGoal, nativeLang: tempNativeLang });
    notify.success('Settings saved');
    onClose();
  };

  const handleCopyId = () => {
    const flash = () => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    };
    navigator.clipboard.writeText(profile.studentId).then(flash, () => {
      // Clipboard API can be blocked (no focus, no permission) — the
      // execCommand path works in those same contexts.
      const el = document.createElement('textarea');
      el.value = profile.studentId;
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      try {
        document.execCommand('copy');
        flash();
      } finally {
        document.body.removeChild(el);
      }
    });
  };

  const handleReset = async () => {
    if (window.confirm('Are you sure you want to reset all your learning progress? This cannot be undone.')) {
      // Recordings live in IndexedDB, which the store's reset (localStorage)
      // does not reach. Clearing here is what makes "reset everything" true.
      await clearClips().catch(() => {});
      resetProgress();
      onClose();
      window.location.reload();
    }
  };

  const handleDeleteVoice = async () => {
    if (
      window.confirm(
        'Delete every voice recording in your Fluency Portfolio? Your floors and rank stay; the audio is gone for good.',
      )
    ) {
      await clearClips().catch(() => {});
      setVoiceDeleted(true);
      notify.success('Voice recordings deleted', { description: 'They were only ever stored on this device.' });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="glass-scrim absolute inset-0"
      />

      {/* Modal Box */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="glass-modal relative w-full max-w-lg overflow-hidden rounded-panel"
      >
        <Card padded={false} className="border-0">
          <div className="flex items-center justify-between p-5 border-b border-line">
            <h3 id="settings-title" className="text-title font-semibold flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary/12 text-primary">
                <SparkIcon size={17} />
              </span>
              Settings
            </h3>
            <button
              onClick={onClose}
              aria-label="Close settings"
              autoFocus
              className="-mr-1.5 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-fg-muted hover:bg-elevated hover:text-fg transition-colors"
            >
              <CloseIcon size={16} />
            </button>
          </div>

          <div className="p-5 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
            {/* Profile — identity carried across every course and language. */}
            <Section icon={<UserIcon size={16} />} title="Profile" subtitle="Who you are across every language">
              <div className="flex items-center gap-3">
                <div
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-lead font-bold text-on-primary"
                  style={{ background: 'linear-gradient(135deg, rgb(var(--primary)), rgb(var(--warn)))' }}
                  aria-hidden="true"
                >
                  {(tempName || 'You').slice(0, 1).toUpperCase()}
                </div>
                <input
                  id="displayName"
                  type="text"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  placeholder="Builder"
                  maxLength={40}
                  aria-label="Display name"
                  className="h-11 min-w-0 flex-1 bg-elevated border border-line rounded-card px-3 text-body outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="mt-3 flex items-center justify-between h-11 bg-elevated border border-line rounded-card px-3">
                <span className="tnum font-mono text-body text-fg-muted">
                  {profile.studentId || 'Assigned on next visit'}
                </span>
                {profile.studentId && (
                  <button
                    type="button"
                    onClick={handleCopyId}
                    className="text-fg-subtle hover:text-fg text-label font-medium"
                  >
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-micro text-fg-subtle leading-normal">
                Fixed once assigned — the same student id follows you across every language you start.
              </p>

              <label htmlFor="nativeLang" className="mt-4 block text-label font-medium text-fg">
                Native language
              </label>
              <select
                id="nativeLang"
                value={tempNativeLang}
                onChange={(e) => setTempNativeLang(e.target.value)}
                className="mt-2 w-full h-11 bg-elevated border border-line rounded-card px-3 text-body outline-none focus:border-primary transition-colors cursor-pointer"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>

              <p className="mt-4 text-label font-medium text-fg">Daily goal</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {GOALS.map((g) => (
                  <button
                    key={g.min}
                    type="button"
                    onClick={() => setTempGoal(g.min)}
                    aria-pressed={tempGoal === g.min}
                    className={`h-10 rounded-card text-label font-medium transition-colors cursor-pointer ${
                      tempGoal === g.min
                        ? 'bg-primary/12 border border-primary/40 text-fg'
                        : 'bg-elevated border border-line text-fg-muted hover:border-line-strong'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-micro text-fg-subtle">Sets your session size.</p>
            </Section>

            {/* Appearance — applies immediately, no Save needed. */}
            <Section
              icon={theme === 'dark' ? <MoonIcon size={16} /> : <SunIcon size={16} />}
              title="Appearance"
              subtitle="Applies right away"
            >
              <Toggle
                checked={theme === 'dark'}
                onChange={() => toggleTheme()}
                label="Dark mode"
                hint="Switch between day and night themes"
              />
              <div className="mt-4">
                <Toggle
                  checked={sfx}
                  onChange={(v) => {
                    setSoundEnabled(v);
                    setSfx(v);
                  }}
                  label="Sound effects"
                  hint="Dings, combos and celebration sounds"
                />
              </div>
            </Section>

            {/* Danger Zone */}
            <Section
              icon={<AlertIcon size={16} />}
              title="Your data"
              subtitle="Recordings are yours — remove them without losing your climb"
              tone="danger"
            >
              <p className="mb-3 text-micro text-fg-subtle leading-normal">
                Your Fluency Portfolio stores voice recordings on this device only. Nothing is
                uploaded.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={handleDeleteVoice}>
                  {voiceDeleted ? 'Recordings deleted' : 'Delete my recordings'}
                </Button>
                <Button variant="danger" size="sm" onClick={handleReset}>
                  Reset all progress
                </Button>
              </div>
            </Section>
          </div>

          <div className="flex justify-end gap-2 p-5 border-t border-line bg-elevated/40">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSave}>
              Save settings
            </Button>
          </div>
        </Card>
      </motion.div>
    </div>
  );
}

function Section({
  icon,
  title,
  subtitle,
  tone = 'default',
  children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  tone?: 'default' | 'danger';
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-card p-4 hairline ${
        tone === 'danger' ? 'bg-danger/6 border-danger/25' : 'bg-elevated/50'
      }`}
    >
      <div className="mb-3.5 flex items-center gap-2.5">
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
            tone === 'danger' ? 'bg-danger/15 text-danger' : 'bg-primary/12 text-primary'
          }`}
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className={`text-label font-semibold ${tone === 'danger' ? 'text-danger' : 'text-fg'}`}>
            {title}
          </p>
          {subtitle && <p className="text-micro text-fg-subtle">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-body font-medium">{label}</p>
        {hint && <p className="text-micro text-fg-subtle">{hint}</p>}
      </div>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`w-12 h-6 shrink-0 rounded-pill transition-colors relative cursor-pointer ${
          checked ? 'bg-primary' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 bg-fg w-5 h-5 rounded-full shadow-sm transition-transform ${
            checked ? 'translate-x-6' : ''
          }`}
        />
      </button>
    </div>
  );
}
