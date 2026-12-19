import { Check } from 'lucide-react';
import { formatDate } from '../domain/format.ts';
import type { Step } from '../domain/statusView.ts';

const STATE_TEXT = { done: 'пройдено', current: 'сейчас', upcoming: 'впереди' };

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-x-3 lg:grid-cols-6">
      {steps.map((step) => {
        const upcoming = step.state === 'upcoming';
        return (
          <li
            key={step.stage}
            aria-current={step.state === 'current' ? 'step' : undefined}
            className={`flex items-baseline gap-2 border-l-4 py-1.5 pl-3 lg:block lg:border-t-4 lg:border-l-0 lg:pt-2 lg:pl-0 ${
              upcoming ? 'border-line' : 'border-accent'
            }`}
          >
            <span
              className={`flex items-center gap-1.5 ${
                step.state === 'current' ? 'font-semibold' : upcoming ? 'text-muted' : ''
              }`}
            >
              {step.label}
              {step.state === 'done' && <Check aria-hidden size={16} className="text-accent" />}
              <span className="sr-only">, {STATE_TEXT[step.state]}</span>
            </span>
            <span className="text-sm text-muted">
              {step.state === 'current' && 'сейчас, '}
              {step.at ? `${formatDate(step.at)}${step.demoDate ? ' (демо)' : ''}` : 'впереди'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
