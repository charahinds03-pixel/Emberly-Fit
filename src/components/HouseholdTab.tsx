import { useState } from 'react';
import { store } from '../lib/store';
import type { Household, Invite, Member } from '../lib/types';

export const AVATAR_COLORS = ['#00E1FF', '#74F9FE', '#0D153A', '#A7FFF3'];
export function avatarStyle(i: number) {
  const bg = AVATAR_COLORS[i % AVATAR_COLORS.length];
  return { background: bg, color: bg === '#0D153A' ? '#fff' : '#0D153A' };
}
export const initials = (n: string) => (n.trim()[0] ?? '?').toUpperCase();

type Props = { household: Household; members: Member[]; invites: Invite[]; meId: string; toast: (m: string) => void; onSignOut: () => void };

export function HouseholdTab({ household, members, invites, meId, toast, onSignOut }: Props) {
  const [contact, setContact] = useState('');
  const link = `${location.origin}${location.pathname}?join=${household.invite_code}`;

  const share = async () => {
    const text = `Join our kitchen "${household.name}" on Emberly: ${link} (code ${household.invite_code})`;
    try { if (navigator.share) { await navigator.share({ title: 'Emberly invite', text }); return; } }
    catch (e) { if ((e as Error).name === 'AbortError') return; /* share blocked: fall back to copy */ }
    try { await navigator.clipboard.writeText(text); toast('Invite link copied'); }
    catch { toast(`Share this code: ${household.invite_code}`); }
  };

  return (
    <>
      <h1 className="title">Your household</h1>
      <section className="card" aria-labelledby="inv-h">
        <div id="inv-h" className="eyebrow">Invite code</div>
        <div className="row between">
          <span className="code">{household.invite_code}</span>
          <button className="btn soft small" onClick={share}>Share invite</button>
        </div>
        <form className="row" onSubmit={async (e) => {
          e.preventDefault(); const c = contact.trim(); if (!c) return;
          await store.addInvite(household.id, c); setContact('');
          toast(`Saved. Send ${c} the invite link so they can join.`);
        }}>
          <label htmlFor="contact" className="sr-only" style={{ position: 'absolute', left: -9999 }}>Email or phone</label>
          <input id="contact" className="input" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Email or phone to invite" />
          <button className="btn small" type="submit">Add</button>
        </form>
      </section>

      <div className="eyebrow">Members</div>
      <section className="card" style={{ padding: '4px 16px' }}>
        {members.map((m, i) => (
          <div className="list-item" key={m.user_id}>
            <span className="avatar" style={avatarStyle(i)}>{initials(m.display_name)}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{m.display_name}{m.user_id === meId ? ' (you)' : ''}</div>
              <div className="muted" style={{ fontSize: 13 }}>{m.role === 'owner' ? 'Owner' : 'Member'} · can edit everything</div>
            </div>
          </div>
        ))}
        {invites.map((v) => (
          <div className="list-item" key={v.id}>
            <span className="avatar" style={{ background: '#E8FFE8' }}>?</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700 }}>{v.contact}</div>
              <div className="muted" style={{ fontSize: 13 }}>Invited · waiting to join</div>
            </div>
          </div>
        ))}
      </section>
      {store.mode === 'demo' && (
        <p className="muted">Demo mode: open this page in a second browser tab and join with the code above to see live sync.</p>
      )}
      <button className="link" onClick={onSignOut}>Sign out</button>
    </>
  );
}
