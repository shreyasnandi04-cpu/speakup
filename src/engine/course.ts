/**
 * The graduation contract shared by every language. A finished course is not
 * just a tall tower: it needs evidence in all four language skills and a
 * strict C2-style capstone remains the final destination.
 */

export const COURSE_COMPETENCIES = [
  { id: 'reading', label: 'Reading', kind: 'choice', detail: 'Understand meaning, detail, and structure.' },
  { id: 'writing', label: 'Writing', kind: 'typed', detail: 'Produce accurate words and sentences.' },
  { id: 'listening', label: 'Listening', kind: 'listening', detail: 'Decode spoken language at natural speed.' },
  { id: 'speaking', label: 'Speaking', kind: 'speech', detail: 'Respond clearly in live conversation.' },
] as const;

export const C2_EVIDENCE_TARGET = 8;
export const C2_PASS_MARK = 0.8;

type AttemptRecord = {
  skillId: string;
  correct: boolean;
  kind?: string;
};

export type CompetencyReport = {
  id: (typeof COURSE_COMPETENCIES)[number]['id'];
  label: string;
  detail: string;
  attempts: number;
  correct: number;
  accuracy: number;
  score: number;
  ready: boolean;
};

export function competencyReport(attempts: AttemptRecord[], lang: string): CompetencyReport[] {
  const prefix = `${lang}.`;

  return COURSE_COMPETENCIES.map((competency) => {
    const evidence = attempts.filter(
      (attempt) => attempt.skillId.startsWith(prefix) && attempt.kind === competency.kind,
    );
    const correct = evidence.filter((attempt) => attempt.correct).length;
    const accuracy = evidence.length ? correct / evidence.length : 0;
    const coverage = Math.min(1, evidence.length / C2_EVIDENCE_TARGET);
    const score = Math.round(accuracy * coverage * 100);

    return {
      id: competency.id,
      label: competency.label,
      detail: competency.detail,
      attempts: evidence.length,
      correct,
      accuracy,
      score,
      ready: evidence.length >= C2_EVIDENCE_TARGET && accuracy >= C2_PASS_MARK,
    };
  });
}

export function c2Ready(report: CompetencyReport[]): boolean {
  return report.length === COURSE_COMPETENCIES.length && report.every((skill) => skill.ready);
}
