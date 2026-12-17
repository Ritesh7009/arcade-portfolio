import { useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { submitContact } from '../api/client';
import { CONTACT } from '../config';

type FormState = 'idle' | 'sending' | 'sent' | 'error';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Final boss contact section: professional channels (no private phone number),
 * resume download, validated contact form with duplicate-submission guard,
 * quick navigation cards, and footer.
 */
export default function FinalBoss() {
  const reduce = useReducedMotion();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<FormState>('idle');
  const [error, setError] = useState('');
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const sending = useRef(false);

  const contactTiles: Array<{
    label: string;
    display: string;
    href: string;
    badgeClass: string;
    copyValue?: string;
    download?: string;
  }> = [];
  if (CONTACT.email)
    contactTiles.push({
      label: 'EMAIL',
      display: CONTACT.email,
      href: `mailto:${CONTACT.email}`,
      badgeClass: 'bg-royal text-white',
      copyValue: CONTACT.email,
    });
  if (CONTACT.github)
    contactTiles.push({
      label: 'GITHUB',
      display: CONTACT.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''),
      href: CONTACT.github,
      badgeClass: 'bg-flame text-white',
    });
  if (CONTACT.linkedin)
    contactTiles.push({
      label: 'LINKEDIN',
      display: CONTACT.linkedin.replace(/^https?:\/\/(www\.)?linkedin\.com\//, '').replace(/\/$/, ''),
      href: CONTACT.linkedin,
      badgeClass: 'bg-royal text-white',
    });
  contactTiles.push({
    label: 'RESUME',
    display: 'Ritesh_Choubey_Resume.pdf',
    href: '/Ritesh_Choubey_Resume.pdf',
    badgeClass: 'bg-ink text-white',
    download: 'Ritesh_Choubey_Resume.pdf',
  });

  const copyText = (label: string, text: string) => {
    void navigator.clipboard
      ?.writeText(text)
      .then(() => {
        setCopiedLabel(label);
        window.setTimeout(() => {
          setCopiedLabel((prev) => (prev === label ? null : prev));
        }, 1500);
      })
      .catch(() => {});
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 1 || cleanName.length > 80) {
      setState('error');
      setError('Please enter your name (1–80 characters).');
      return;
    }
    if (!EMAIL_RE.test(cleanEmail) || cleanEmail.length > 254) {
      setState('error');
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanMessage.length < 1 || cleanMessage.length > 2000) {
      setState('error');
      setError('Please enter a message (1–2000 characters).');
      return;
    }

    if (import.meta.env.VITE_STATIC === 'true') {
      const body = cleanMessage + '\n\n' + cleanName + '\n' + cleanEmail;
      window.location.href = 'mailto:' + CONTACT.email + '?subject=' + encodeURIComponent('Portfolio inquiry from ' + cleanName) + '&body=' + encodeURIComponent(body);
      setState('sent');
      setError('');
      return;
    }
    sending.current = true;
    setState('sending');
    setError('');
    try {
      await submitContact(cleanName, cleanEmail, cleanMessage, website);
      setState('sent');
      setName('');
      setEmail('');
      setMessage('');
      setWebsite('');
    } catch (err) {
      setState('error');
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the API. Message not sent — try email directly.',
      );
    } finally {
      sending.current = false;
    }
  };

  const inputClass =
    'w-full border-2 border-ink bg-white px-3.5 py-3 font-mono text-sm placeholder:text-faded';
  const labelClass = 'block font-mono text-[11px] font-bold tracking-[0.18em]';

  return (
    <section
      id="contact"
      className="relative overflow-hidden border-t-2 border-ink bg-sun px-4 pb-10 pt-16 sm:px-8 sm:pt-20 lg:px-16"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 right-2 select-none font-display text-[15rem] leading-none text-ink/10"
      >
        11
      </span>
      <div className="relative mx-auto max-w-[1280px]">
        <p className="font-mono text-[11px] font-bold tracking-[0.22em]">
          FINAL BOSS · READY PLAYER TWO?
        </p>
        <div className="mt-4 grid items-end gap-6 lg:grid-cols-[1.5fr_1fr]">
          <motion.h2
            initial={reduce ? false : { y: 14 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="font-display text-[min(11.4vw,6.5rem)] uppercase leading-[0.94] tracking-tight lg:text-[min(6.5vw,6.25rem)]"
          >
            Insert Coin.<br />
            Game Clear.
          </motion.h2>
          <div className="border-l-4 border-ink pl-4">
            <p className="font-cond text-3xl font-bold sm:text-4xl">Let’s build something together.</p>
            <p className="mt-2 max-w-[50ch] font-mono text-sm leading-relaxed">
              I’m open to backend and full-stack internships. Tell me about your team or a project you’re working on.
            </p>
          </div>
        </div>

        {contactTiles.length > 0 && (
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {contactTiles.map((tile) => (
              <li
                key={tile.label}
                className="hard-shadow-sm flex min-w-0 items-center justify-between gap-2 border-2 border-ink bg-panel px-4 py-3"
              >
                <a
                  href={tile.href}
                  download={tile.download}
                  target={tile.href.startsWith('http') ? '_blank' : undefined}
                  rel={tile.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="min-w-0 flex-1 hover:underline"
                >
                  <span
                    className={`inline-block px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-[0.16em] ${tile.badgeClass}`}
                  >
                    {tile.label}
                  </span>
                  <span className="mt-1.5 block [overflow-wrap:anywhere] font-mono text-xs font-bold">
                    {tile.display}
                  </span>
                </a>
                {tile.copyValue ? (
                  <button
                    type="button"
                    onClick={() => copyText(tile.label, tile.copyValue!)}
                    aria-label={`Copy ${tile.label.toLowerCase()}`}
                    className="shrink-0 cursor-pointer border-2 border-ink bg-cream px-2 py-1 font-mono text-[10px] font-bold tracking-wider hover:bg-sun"
                  >
                    {copiedLabel === tile.label ? 'COPIED ✓' : 'COPY'}
                  </button>
                ) : (
                  <a
                    href={tile.href}
                    download={tile.download}
                    target={tile.href.startsWith('http') ? '_blank' : undefined}
                    rel={tile.href.startsWith('http') ? 'noreferrer' : undefined}
                    aria-hidden="true"
                    tabIndex={-1}
                    className="shrink-0 font-cond text-2xl font-bold"
                  >
                    {tile.download ? '↓' : '↗'}
                  </a>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.15fr_1fr]">
          {/* Contact form */}
          <form
            onSubmit={onSubmit}
            onChange={() => { if (state === 'sent') setState('idle'); }}
            className="hard-shadow border-2 border-ink bg-panel p-6 sm:p-7"
          >
            <p className="font-mono text-[11px] font-bold tracking-[0.2em]">
              {import.meta.env.VITE_STATIC === 'true' ? 'DRAFT AN EMAIL · SEND IN YOUR MAIL APP' : 'SEND A MESSAGE'}
            </p>
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className={labelClass}>
                  YOUR NAME
                </label>
                <input
                  id="contact-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  readOnly={state === 'sending'}
                  required
                  maxLength={80}
                  placeholder="Player Two"
                  className={`${inputClass} mt-2`}
                />
              </div>
              <div>
                <label htmlFor="contact-email" className={labelClass}>
                  YOUR EMAIL
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={state === 'sending'}
                  required
                  maxLength={254}
                  placeholder="you@example.com"
                  className={`${inputClass} mt-2`}
                />
              </div>
            </div>
            <div className="mt-5">
              <label htmlFor="contact-message" className={labelClass}>
                MESSAGE
              </label>
              <textarea
                id="contact-message"
                readOnly={state === 'sending'}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
                maxLength={2000}
                rows={5}
                placeholder="Tell me about the role, project or idea…"
                className={`${inputClass} mt-2 resize-y`}
              />
            </div>
            <button
              type="submit"
              disabled={state === 'sending'}
              className="hard-shadow-md btn-press mt-6 w-full border-2 border-ink bg-royal px-6 py-4 font-mono text-sm font-bold tracking-[0.14em] text-white disabled:opacity-60 sm:w-auto"
            >
              {state === 'sending' ? 'SENDING…' : import.meta.env.VITE_STATIC === 'true' ? 'OPEN EMAIL APP ↗' : 'PRESS START — SEND MESSAGE'}
            </button>
            {state === 'sent' && (
              <p
                role="status"
                className="mt-5 border-2 border-ink bg-sun px-4 py-3 font-mono text-sm font-bold"
              >
                {import.meta.env.VITE_STATIC === 'true'
                  ? `Email draft opened — or email ${CONTACT.email} directly using the tile above.`
                  : 'MESSAGE RECEIVED — GAME CLEAR. Your message was saved. Notification delivery is not guaranteed.'}
              </p>
            )}
            {state === 'error' && (
              <p
                role="alert"
                className="mt-5 border-2 border-ink bg-flame px-4 py-3 font-mono text-sm font-bold text-white"
              >
                {error}
              </p>
            )}
          </form>

          {/* Link cards back into the levels */}
          <div className="flex flex-col gap-6">
            <a
              href="#work"
              className="hard-shadow-md btn-press flex items-center justify-between gap-6 border-2 border-ink bg-panel px-6 py-6"
            >
              <span>
                <span className="block font-mono text-base font-bold">Selected work</span>
                <span className="mt-1 block font-mono text-xs text-faded">
                  Level 01 · projects
                </span>
              </span>
              <span aria-hidden="true" className="font-cond text-4xl font-bold">
                ↗
              </span>
            </a>
            <a
              href="#about"
              className="hard-shadow-md btn-press flex items-center justify-between gap-6 border-2 border-ink bg-panel px-6 py-6"
            >
              <span>
                <span className="block font-mono text-base font-bold">Player profile</span>
                <span className="mt-1 block font-mono text-xs text-faded">
                  Level 02 · about
                </span>
              </span>
              <span aria-hidden="true" className="font-cond text-4xl font-bold">
                ↗
              </span>
            </a>
            <a
              href="#top"
              className="hard-shadow-md btn-press flex items-center justify-between gap-6 border-2 border-ink bg-panel px-6 py-6"
            >
              <span>
                <span className="block font-mono text-base font-bold">Back to Arcade</span>
                <span className="mt-1 block font-mono text-xs text-faded">
                  Hero cabinet · play 4 games
                </span>
              </span>
              <span aria-hidden="true" className="font-cond text-4xl font-bold">
                ↑
              </span>
            </a>
          </div>
        </div>

        <footer className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-6 font-mono text-[11px] font-bold tracking-[0.18em]">
          <span>RITESH CHOUBEY · INDIA</span>
          <span>BACKEND DEVELOPER · JAVA · SPRING BOOT · PYTHON (EXPLORING)</span>
        </footer>
      </div>
    </section>
  );
}
