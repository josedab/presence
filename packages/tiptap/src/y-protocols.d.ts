declare module 'y-protocols/awareness' {
  import type { Doc } from 'yjs';

  export class Awareness {
    doc: Doc;
    clientID: number;
    states: Map<number, unknown>;
    meta: Map<number, unknown>;

    constructor(doc: Doc);

    getLocalState(): unknown;
    setLocalState(state: unknown): void;
    setLocalStateField(field: string, value: unknown): void;
    getStates(): Map<number, unknown>;

    on(event: 'update', callback: (changes: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => void): void;
    on(event: 'change', callback: (changes: { added: number[]; updated: number[]; removed: number[] }, origin: unknown) => void): void;
    off(event: 'update' | 'change', callback: (...args: unknown[]) => void): void;

    destroy(): void;
  }

  export function encodeAwarenessUpdate(awareness: Awareness, clients: number[]): Uint8Array;
  export function applyAwarenessUpdate(awareness: Awareness, update: Uint8Array, origin: unknown): void;
  export function removeAwarenessStates(awareness: Awareness, clients: number[], origin: unknown): void;
}
