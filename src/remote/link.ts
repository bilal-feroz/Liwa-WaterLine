/**
 * A link carries messages between the stage and phones. There are two: one
 * that reaches other windows of the same browser with no network at all, and
 * one that reaches any phone. The room logic does not care which is in use.
 */
export interface HostHandlers {
  onMessage(connection: string, data: unknown): void;
  onLeave(connection: string): void;
}

export interface HostLink {
  /** Resolves once phones can join. Rejects if this link cannot be used. */
  open(handlers: HostHandlers): Promise<void>;
  send(connection: string, data: unknown): void;
  close(): void;
}

export interface PhoneHandlers {
  onMessage(data: unknown): void;
  /** The stage went away without saying goodbye. */
  onLost(): void;
}

export interface PhoneLink {
  /** Resolves once the stage has answered. Rejects if it cannot be reached. */
  open(handlers: PhoneHandlers): Promise<void>;
  send(data: unknown): void;
  close(): void;
}
