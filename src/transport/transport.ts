import type { UltronCommand, UltronEvent } from "../core/protocol";

export type EventListener = (event: UltronEvent) => void;

export interface UltronTransport {
  readonly isMock: boolean;
  start(): void;
  send(command: UltronCommand): void;
  onEvent(listener: EventListener): () => void;
  dispose(): void;
}
