import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Agent, PropertyDetail } from '@shared/types';
import { LoadError, sendLead } from '../api';

export type ContactKind = 'tour' | 'message';

export interface ContactAgentDialogProps {
  /** null = closed */
  kind: ContactKind | null;
  property: PropertyDetail;
  agent: Agent;
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * "Schedule Tour" / "Message Agent" (Agent Profile & Direct Contact seat).
 *
 * Native modal <dialog>: the browser makes the rest of the page inert and
 * handles the backdrop. On top of that we:
 *  - move focus to the first field on open and back to the opener on close
 *  - trap Tab/Shift+Tab inside the dialog (consistent across browsers)
 *  - close on Escape
 */
export function ContactAgentDialog({ kind, property, agent, onClose }: ContactAgentDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (kind && !dialog.open) {
      opener.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!kind && dialog.open) {
      dialog.close();
    }
  }, [kind]);

  // Return focus to whatever opened the dialog (WCAG 2.4.3).
  useEffect(() => {
    if (!kind && opener.current) {
      opener.current.focus();
      opener.current = null;
    }
  }, [kind]);

  const onKeyDown = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== 'Tab' || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (el) => !el.closest('[aria-hidden="true"]')
    );
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    // Tab/Escape handling on a modal dialog is the WAI-ARIA dialog pattern;
    // the rule doesn't treat <dialog> as interactive.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onKeyDown={onKeyDown}
      // Native close (e.g. a form method="dialog") keeps React state in sync
      onClose={() => kind && onClose()}
      className="w-[calc(100%-2rem)] max-w-lg rounded-lg p-0 text-ink shadow-xl backdrop:bg-ink/60"
    >
      {kind && (
        <ContactForm
          key={kind}
          kind={kind}
          property={property}
          agent={agent}
          titleId={titleId}
          descId={descId}
          onClose={onClose}
        />
      )}
    </dialog>
  );
}

interface FieldErrors {
  name?: string;
  email?: string;
  phone?: string;
  message?: string;
}

// Mirrors server/src/inputs.ts parseLead
function validate(v: { name: string; email: string; phone: string; message: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!v.name.trim()) errors.name = 'Enter your name.';
  if (!/^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/.test(v.email.trim())) {
    errors.email = 'Enter an email address like name@example.com.';
  }
  if (v.phone.trim() && !/^[0-9+().\-\s]{7,40}$/.test(v.phone.trim())) {
    errors.phone = 'Enter a phone number using digits, spaces, dashes or parentheses.';
  }
  if (!v.message.trim()) errors.message = 'Enter a message.';
  else if (v.message.length > 2000) errors.message = 'Keep your message under 2,000 characters.';
  return errors;
}

function ContactForm({
  kind,
  property,
  agent,
  titleId,
  descId,
  onClose,
}: {
  kind: ContactKind;
  property: PropertyDetail;
  agent: Agent;
  titleId: string;
  descId: string;
  onClose: () => void;
}) {
  const ids = { name: useId(), email: useId(), phone: useId(), message: useId(), hp: useId() };
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    message:
      kind === 'tour'
        ? `I'd like to tour ${property.address.street}. Times that work for me: `
        : `I have a question about ${property.address.street}: `,
  });
  const [website, setWebsite] = useState(''); // honeypot
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [failure, setFailure] = useState('');
  const doneRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (status === 'sent') doneRef.current?.focus();
  }, [status]);

  const set = (field: keyof typeof values) => (value: string) =>
    setValues((v) => ({ ...v, [field]: value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    const found = validate(values);
    setErrors(found);
    const firstInvalid = (['name', 'email', 'phone', 'message'] as const).find((f) => found[f]);
    if (firstInvalid) {
      document.getElementById(ids[firstInvalid])?.focus();
      return;
    }
    setStatus('sending');
    try {
      await sendLead({
        propertyId: property.id,
        kind,
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        message: values.message.trim(),
        website,
      });
      setStatus('sent');
    } catch (err) {
      setFailure(
        err instanceof LoadError && err.kind === 'offline'
          ? "You're offline. Your message wasn't sent; try again when you're connected."
          : "Your message wasn't sent. Please try again."
      );
      setStatus('failed');
    }
  };

  const title = kind === 'tour' ? 'Schedule a tour' : `Message ${agent.fullName}`;
  const field =
    'mt-1 block w-full rounded-md border bg-white px-3 py-2 text-ink min-h-target aria-[invalid=true]:border-2 aria-[invalid=true]:border-red-700';
  const describedBy = (f: keyof FieldErrors, hint?: string) =>
    [errors[f] ? `${ids[f]}-error` : null, hint].filter(Boolean).join(' ') || undefined;
  const errorText = (f: keyof FieldErrors) =>
    errors[f] ? (
      <p id={`${ids[f]}-error`} className="mt-1 text-sm font-medium text-red-700">
        {errors[f]}
      </p>
    ) : null;

  return (
    <div className="p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-xl font-semibold">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="-mr-2 -mt-2 inline-flex min-h-target min-w-target items-center justify-center rounded-md text-2xl leading-none hover:bg-slate-100"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <p id={descId} className="mt-1 text-muted">
        Goes directly to {agent.fullName} at {agent.brokerage}, the listing agent for{' '}
        {property.title}. We don&apos;t sell your details or pass them to other agents.
      </p>

      {status === 'sent' ? (
        <div className="mt-6">
          <p role="status" className="rounded-md border border-green-700 bg-green-50 p-4 text-green-900">
            Sent. {agent.fullName} will reply to you directly at {values.email.trim()}.
          </p>
          <button
            ref={doneRef}
            type="button"
            onClick={onClose}
            className="mt-4 inline-flex min-h-target items-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover"
          >
            Done
          </button>
        </div>
      ) : (
        <form ref={formRef} noValidate onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
          <p className="text-sm text-muted">All fields are required except phone.</p>
          <div>
            <label htmlFor={ids.name} className="font-medium">
              Your name
            </label>
            <input
              id={ids.name}
              data-autofocus
              autoComplete="name"
              value={values.name}
              onChange={(e) => set('name')(e.target.value)}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={describedBy('name')}
              className={field}
            />
            {errorText('name')}
          </div>
          <div>
            <label htmlFor={ids.email} className="font-medium">
              Email
            </label>
            <input
              id={ids.email}
              type="email"
              autoComplete="email"
              value={values.email}
              onChange={(e) => set('email')(e.target.value)}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={describedBy('email')}
              className={field}
            />
            {errorText('email')}
          </div>
          <div>
            <label htmlFor={ids.phone} className="font-medium">
              Phone <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id={ids.phone}
              type="tel"
              autoComplete="tel"
              value={values.phone}
              onChange={(e) => set('phone')(e.target.value)}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={describedBy('phone')}
              className={field}
            />
            {errorText('phone')}
          </div>
          <div>
            <label htmlFor={ids.message} className="font-medium">
              Message
            </label>
            <textarea
              id={ids.message}
              rows={4}
              maxLength={2000}
              value={values.message}
              onChange={(e) => set('message')(e.target.value)}
              aria-invalid={errors.message ? true : undefined}
              aria-describedby={describedBy('message')}
              className={field}
            />
            {errorText('message')}
          </div>

          {/* Honeypot: hidden from sighted users, screen readers and the Tab order. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor={ids.hp}>Leave this field empty</label>
            <input
              id={ids.hp}
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          {status === 'failed' && (
            <p role="alert" className="rounded-md border border-red-700 bg-red-50 p-3 text-red-800">
              {failure}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-target items-center rounded-md border border-brand px-4 font-semibold text-brand hover:bg-blue-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              aria-disabled={status === 'sending' || undefined}
              className="inline-flex min-h-target items-center rounded-md bg-brand px-4 font-semibold text-white hover:bg-brand-hover aria-disabled:cursor-wait aria-disabled:opacity-70"
            >
              {status === 'sending' ? 'Sending…' : kind === 'tour' ? 'Request tour' : 'Send message'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
