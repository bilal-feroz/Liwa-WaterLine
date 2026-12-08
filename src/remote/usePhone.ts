import { useCallback, useEffect, useRef, useState } from 'react';
import { localPhoneLink } from './localLink';
import { peerPhoneLink } from './peerLink';
import { joinRoom, type PhoneSession, type PhoneStatus } from './phone';
import { phoneId } from './phoneId';
import type { Role, StageSnapshot } from './protocol';

export interface Phone {
  status: PhoneStatus;
  role: Role | null;
  stage: StageSnapshot | null;
  /** The guess the stage holds for this phone, if any. */
  voted: number | null;
  send: PhoneSession['send'];
}

/** `?link=peer` skips the same-browser link, to rehearse the path real phones take. */
function linksFor(search: string) {
  return new URLSearchParams(search).get('link') === 'peer'
    ? [(code: string) => peerPhoneLink(code)]
    : [(code: string) => localPhoneLink(code), (code: string) => peerPhoneLink(code)];
}

/** Joins a room for as long as the component is mounted. */
export function usePhone(code: string | null, key: string | null, attempt = 0): Phone {
  const [status, setStatus] = useState<PhoneStatus>('connecting');
  const [role, setRole] = useState<Role | null>(null);
  const [stage, setStage] = useState<StageSnapshot | null>(null);
  const [voted, setVoted] = useState<number | null>(null);
  const session = useRef<PhoneSession | null>(null);

  useEffect(() => {
    if (!code) return;
    setStatus('connecting');
    setRole(null);
    setStage(null);
    setVoted(null);

    const joined = joinRoom(
      code,
      { onStatus: setStatus, onRole: setRole, onStage: setStage, onVoted: setVoted },
      { phoneId: phoneId(), key, links: linksFor(window.location.search) },
    );
    session.current = joined;

    // Tell the stage straight away when the tab is closed, not after a timeout.
    const leave = () => joined.leave();
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      joined.leave();
      session.current = null;
    };
  }, [code, key, attempt]);

  const send = useCallback<PhoneSession['send']>((message) => session.current?.send(message), []);

  return { status, role, stage, voted, send };
}
