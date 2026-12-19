import type { Snapshot } from '../data/repository.ts';
import type { SendEvent } from '../data/useOrder.ts';

export interface PageProps {
  snapshot: Snapshot;
  send: SendEvent;
}
