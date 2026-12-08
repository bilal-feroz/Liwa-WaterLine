import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HostLink, PhoneLink } from './link';
import { localHostLink, localPhoneLink } from './localLink';

const open: (HostLink | PhoneLink)[] = [];
const track = <T extends HostLink | PhoneLink>(link: T): T => {
  open.push(link);
  return link;
};

afterEach(() => {
  for (const link of open.splice(0)) link.close();
});

/** Messages cross a BroadcastChannel on a later turn of the event loop. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

async function pair(code: string) {
  const fromPhone = vi.fn();
  const left = vi.fn();
  const host = track(localHostLink(code));
  await host.open({ onMessage: fromPhone, onLeave: left });

  const fromStage = vi.fn();
  const lost = vi.fn();
  const phone = track(localPhoneLink(code));
  await phone.open({ onMessage: fromStage, onLost: lost });

  return { host, phone, fromPhone, fromStage, left, lost };
}

describe('the same-browser link', () => {
  it('carries a message from the phone to the stage', async () => {
    const { phone, fromPhone } = await pair('AAAAA2');
    phone.send({ t: 'vote', minutes: 35 });
    await settle();

    expect(fromPhone).toHaveBeenCalledOnce();
    expect(fromPhone.mock.calls[0]?.[1]).toEqual({ t: 'vote', minutes: 35 });
  });

  it('carries a reply back to that phone only', async () => {
    const { host, phone, fromPhone, fromStage } = await pair('AAAAA3');
    const otherStage = vi.fn();
    const other = track(localPhoneLink('AAAAA3'));
    await other.open({ onMessage: otherStage, onLost: vi.fn() });

    phone.send('hello');
    await settle();
    const connection = fromPhone.mock.calls[0]?.[0] as string;
    host.send(connection, { t: 'closed' });
    await settle();

    expect(fromStage).toHaveBeenCalledWith({ t: 'closed' });
    expect(otherStage).not.toHaveBeenCalled();
  });

  it('keeps rooms with different codes apart', async () => {
    const { fromPhone } = await pair('AAAAA4');
    const elsewhere = track(localHostLink('BBBBB4'));
    await elsewhere.open({ onMessage: vi.fn(), onLeave: vi.fn() });
    const phone = track(localPhoneLink('BBBBB4'));
    await phone.open({ onMessage: vi.fn(), onLost: vi.fn() });

    phone.send('for the other room');
    await settle();

    expect(fromPhone).not.toHaveBeenCalled();
  });

  it('gives up quickly when no stage is open in this browser', async () => {
    const phone = track(localPhoneLink('CCCCC5', 40));
    await expect(phone.open({ onMessage: vi.fn(), onLost: vi.fn() })).rejects.toThrow();
  });

  it('tells the stage when a phone leaves', async () => {
    const { phone, left } = await pair('AAAAA6');
    phone.close();
    await settle();
    expect(left).toHaveBeenCalledOnce();
  });

  it('tells the phones when the stage closes', async () => {
    const { host, lost } = await pair('AAAAA7');
    host.close();
    await settle();
    expect(lost).toHaveBeenCalledOnce();
  });

  it('does not deliver to a connection that never joined', async () => {
    const { host, fromStage } = await pair('AAAAA8');
    host.send('somebody-else', 'hello');
    await settle();
    expect(fromStage).not.toHaveBeenCalled();
  });
});
