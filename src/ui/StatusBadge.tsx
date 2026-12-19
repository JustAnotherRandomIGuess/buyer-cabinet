import type { Tone } from '../domain/statusView.ts';

const TONES: Record<Tone, string> = {
  action: 'bg-action-bg text-action',
  progress: 'bg-progress-bg text-progress',
  done: 'bg-done-bg text-done',
  stopped: 'bg-stopped-bg text-stopped',
};

export function StatusBadge({ tone, children }: { tone: Tone; children: string }) {
  return (
    <span className={`inline-block rounded px-2 py-0.5 text-sm font-medium ${TONES[tone]}`}>
      {children}
    </span>
  );
}
