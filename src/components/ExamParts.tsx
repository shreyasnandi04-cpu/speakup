import { cn } from '../lib/cn';
import { SKILL_ICONS } from './skillIcons';
import { EXAM_PARTS, type ExamPartId } from '../engine/test';


export function ExamParts({ active }: { active: ExamPartId }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Exam parts">
      {EXAM_PARTS.map((part) => {
        const Icon = SKILL_ICONS[part.id];
        const current = part.id === active;
        return (
          <div
            key={part.id}
            className={cn(
              'flex items-center gap-2 rounded-card px-3 py-2.5 hairline transition-colors',
              current ? 'border-primary/40 bg-primary/10 text-primary' : 'bg-elevated text-fg-muted',
            )}
          >
            <Icon size={15} />
            <span className="text-label font-medium">{part.label}</span>
          </div>
        );
      })}
    </div>
  );
}
