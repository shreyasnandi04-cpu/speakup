import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardHeader } from '../components/ui/Card';
import { CloseIcon, GameIcon, MicIcon } from '../components/ui/Icons';
import { ProgressRing } from '../components/ui/ProgressRing';
import { duration, ease, popIn, riseIn, staggerParent, staticVariants } from '../design/motion';
import { CEFR_LEVELS, isDue, masteryOf, retrievability } from '../engine/mastery';
import { skillsForLang, type Skill } from '../engine/content';
import { useStore } from '../store';

const W = 760;
const H = 390;
/** Room reserved at the frame edge for a node's radius plus its label. */
const EDGE_PAD_X = 120;
const EDGE_PAD_Y = 74;

type Node = { skill: Skill; x: number; y: number };

/**
 * Deterministic radial layout: CEFR level sets the radius, so the graph reads
 * outward from A1 at the core to C2 at the rim. Skills spread evenly around
 * their ring. This is a living graph — node size and glow track mastery — but
 * the positions are stable so the learner can build a spatial memory of it.
 */
function layout(skills: Skill[]): Node[] {
  const byLevel = new Map<string, Skill[]>();
  for (const s of skills) {
    const arr = byLevel.get(s.cefr) ?? [];
    arr.push(s);
    byLevel.set(s.cefr, arr);
  }

  const nodes: Node[] = [];
  const cx = W / 2;
  const cy = H / 2;

  // Ring only over levels this language actually has, so a course that stops at
  // B2 still fills the frame instead of leaving the outer rings empty.
  const rings = CEFR_LEVELS.filter((l) => (byLevel.get(l) ?? []).length > 0);
  const maxRx = W / 2 - EDGE_PAD_X;
  const maxRy = H / 2 - EDGE_PAD_Y;

  rings.forEach((level, ringIdx) => {
    const group = byLevel.get(level) ?? [];
    // t walks 0 (innermost) to 1 (outermost); radii are scaled so the outermost
    // ring lands exactly inside the padded frame — nodes can never overflow.
    const t = rings.length === 1 ? 0 : ringIdx / (rings.length - 1);
    const rx = 78 + t * (maxRx - 78);
    const ry = 58 + t * (maxRy - 58);

    group.forEach((skill, i) => {
      // Offset each ring so nodes do not stack radially on the ring below.
      const angle = (i / group.length) * Math.PI * 2 + ringIdx * 0.55 - Math.PI / 2;
      nodes.push({
        skill,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
  });

  return nodes;
}

/** Edges connect each skill to the nearest lower-level skill of the same kind —
 *  the "you needed this before that" relationship. */
function buildEdges(nodes: Node[]): Array<[Node, Node]> {
  const edges: Array<[Node, Node]> = [];
  for (const node of nodes) {
    const myLevel = CEFR_LEVELS.indexOf(node.skill.cefr);
    if (myLevel === 0) continue;

    const candidates = nodes.filter(
      (n) => CEFR_LEVELS.indexOf(n.skill.cefr) < myLevel,
    );
    if (!candidates.length) continue;

    const sameKind = candidates.filter((n) => n.skill.kind === node.skill.kind);
    const pool = sameKind.length ? sameKind : candidates;
    const nearest = pool.reduce((best, n) => {
      const d = (n.x - node.x) ** 2 + (n.y - node.y) ** 2;
      const bd = (best.x - node.x) ** 2 + (best.y - node.y) ** 2;
      return d < bd ? n : best;
    });
    edges.push([nearest, node]);
  }
  return edges;
}

export function SkillGraphScreen() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const targetLang = useStore((s) => s.profile.targetLang);
  const skillStates = useStore((s) => s.skills);
  const [selected, setSelected] = useState<Skill | null>(null);

  const skills = useMemo(() => skillsForLang(targetLang), [targetLang]);
  const nodes = useMemo(() => layout(skills), [skills]);
  const edges = useMemo(() => buildEdges(nodes), [nodes]);

  const masteryFor = (id: string) => {
    const st = skillStates[id];
    return st ? masteryOf(st) : 0;
  };

  return (
    <div className="flex flex-col gap-5">
      <Card padded={false} className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5 pb-0">
          <div>
            <h2 className="text-title">Your skill graph</h2>
            <p className="mt-1 text-label text-fg-muted">
              Generated from your mastery model — not a fixed tree. Node size is mastery,
              a ring means it is due for review.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="mastery">Mastered</Badge>
            <Badge tone="primary">In progress</Badge>
            <Badge tone="warn">Due</Badge>
            <Badge>Not started</Badge>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full min-w-[640px]"
            role="img"
            aria-label={`Skill graph with ${skills.length} skills`}
          >
            <g>
              {edges.map(([from, to], i) => {
                const strength = Math.max(masteryFor(from.skill.id), 0.08);
                return (
                  <motion.line
                    key={`${from.skill.id}-${to.skill.id}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke="rgb(var(--primary))"
                    strokeWidth={0.6 + strength * 1.8}
                    strokeOpacity={0.1 + strength * 0.35}
                    initial={reduced ? false : { pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ duration: duration.deliberate, ease: ease.out, delay: i * 0.02 }}
                  />
                );
              })}
            </g>

            <g>
              {nodes.map((node, i) => {
                const st = skillStates[node.skill.id];
                const m = masteryFor(node.skill.id);
                const started = !!st && st.reps > 0;
                const due = st ? isDue(st) : false;
                const r = 12 + m * 13;
                const isSelected = selected?.id === node.skill.id;

                const fill = !started
                  ? 'rgb(var(--line-strong))'
                  : m > 0.72
                    ? 'rgb(var(--mastery))'
                    : 'rgb(var(--primary))';

                return (
                  <motion.g
                    key={node.skill.id}
                    initial={reduced ? false : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      duration: duration.slow,
                      ease: ease.out,
                      delay: 0.1 + i * 0.03,
                    }}
                    style={{ transformOrigin: `${node.x}px ${node.y}px`, cursor: 'pointer' }}
                    onClick={() => setSelected(node.skill)}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.skill.label}, ${node.skill.cefr}, mastery ${Math.round(m * 100)} percent${due ? ', due for review' : ''}`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelected(node.skill);
                      }
                    }}
                  >
                    {due && (
                      <motion.circle
                        cx={node.x}
                        cy={node.y}
                        r={r + 7}
                        fill="none"
                        stroke="rgb(var(--warn))"
                        strokeWidth={1.5}
                        strokeDasharray="3 4"
                        animate={reduced ? undefined : { rotate: 360 }}
                        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
                        style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={r + 4}
                        fill="none"
                        stroke="rgb(var(--fg))"
                        strokeWidth={1.5}
                      />
                    )}
                    <circle cx={node.x} cy={node.y} r={r} fill={fill} fillOpacity={started ? 0.9 : 0.5} />
                    <text
                      x={node.x}
                      y={node.y + r + 14}
                      textAnchor="middle"
                      className="fill-current text-fg-muted"
                      style={{ fontSize: 10.5 }}
                    >
                      {node.skill.label.length > 20
                        ? `${node.skill.label.slice(0, 19)}…`
                        : node.skill.label}
                    </text>
                  </motion.g>
                );
              })}
            </g>
          </svg>
        </div>
      </Card>

      <AnimatePresence>
        {selected && (
          <motion.div
            variants={reduced ? staticVariants : popIn}
            initial="hidden"
            animate="show"
            exit="exit"
          >
            <SkillDetail
              skill={selected}
              onClose={() => setSelected(null)}
              onPractice={() => navigate('/play')}
              onSpeak={() => navigate('/lab')}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={staggerParent(skills.length)} initial="hidden" animate="show">
        <Card>
          <CardHeader title="All skills" subtitle="Sorted by what needs you most" />
          <motion.ul className="grid gap-2 sm:grid-cols-2">
            {[...skills]
              .sort((a, b) => masteryFor(a.id) - masteryFor(b.id))
              .map((skill) => {
                const st = skillStates[skill.id];
                const m = masteryFor(skill.id);
                return (
                  <motion.li
                    key={skill.id}
                    variants={reduced ? staticVariants : riseIn}
                    className="flex items-center gap-3 rounded-card bg-elevated px-3.5 py-2.5 hairline"
                  >
                    <ProgressRing value={m} size={38} stroke={4} label={skill.label} tone={m > 0.72 ? 'mastery' : 'primary'} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-label font-medium">{skill.label}</p>
                      <p className="text-micro text-fg-subtle">
                        {skill.cefr} · {skill.kind}
                        {st && st.reps > 0
                          ? ` · recall ${Math.round(retrievability(st) * 100)}%`
                          : ' · not started'}
                      </p>
                    </div>
                  </motion.li>
                );
              })}
          </motion.ul>
        </Card>
      </motion.div>
    </div>
  );
}

function SkillDetail({
  skill,
  onClose,
  onPractice,
  onSpeak,
}: {
  skill: Skill;
  onClose: () => void;
  onPractice: () => void;
  onSpeak: () => void;
}) {
  const st = useStore((s) => s.skills[skill.id]);
  const m = st ? masteryOf(st) : 0;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge tone="primary">{skill.cefr}</Badge>
            <Badge>{skill.kind}</Badge>
            {st && isDue(st) && <Badge tone="warn">Due now</Badge>}
          </div>
          <h3 className="text-title">{skill.label}</h3>

          {st && st.reps > 0 ? (
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 text-label sm:grid-cols-4">
              <Stat label="Mastery" value={`${Math.round(m * 100)}%`} />
              <Stat label="Recall now" value={`${Math.round(retrievability(st) * 100)}%`} />
              <Stat label="Stability" value={`${st.stability.toFixed(1)}d`} />
              <Stat label="Reviews" value={`${st.reps}`} />
            </dl>
          ) : (
            <p className="mt-3 text-label text-fg-muted">
              Not started yet — it will appear in your mix once the scheduler picks it up.
            </p>
          )}

          <div className="mt-5 flex flex-wrap gap-2.5">
            <Button size="sm" onClick={onPractice} icon={<GameIcon size={16} />}>
              Practice this
            </Button>
            {skill.kind === 'phonology' && (
              <Button size="sm" variant="secondary" onClick={onSpeak} icon={<MicIcon size={16} />}>
                Open in lab
              </Button>
            )}
          </div>
        </div>

        <button
          onClick={onClose}
          aria-label="Close skill detail"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-pill text-fg-muted transition-colors hover:bg-elevated hover:text-fg cursor-pointer"
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-micro text-fg-subtle">{label}</dt>
      <dd className="tnum text-body font-medium">{value}</dd>
    </div>
  );
}
