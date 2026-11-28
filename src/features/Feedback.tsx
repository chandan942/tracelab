import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Check, Copy, LoaderCircle, MessageSquare, X } from 'lucide-react';

export type Feedback = {
  type: string;
  rating?: number;
  message: string;
  email?: string;
  context?: { route: string; exampleId: string; version: string; viewport: string };
};
export type FeedbackRecord = { id: string; time: string; status: 'sent' | 'failed'; feedback: Feedback; error?: string };
export interface FeedbackService { submit(feedback: Feedback): Promise<void> }

const recordsKey = 'tracelab-feedback-records-v1';
const lastSubmitKey = 'tracelab-feedback-last-submit-v1';
const endpoint = import.meta.env.VITE_FEEDBACK_ENDPOINT?.trim();

export class FeedbackUnavailableError extends Error {}
export class FeedbackRequestError extends Error {}

export function getFeedbackRecords(): FeedbackRecord[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(recordsKey) || '[]');
    return Array.isArray(parsed) ? parsed.filter((item): item is FeedbackRecord => Boolean(item && typeof item.id === 'string' && typeof item.time === 'string' && ['sent', 'failed'].includes(item.status))) : [];
  } catch { return []; }
}
function saveRecords(records: FeedbackRecord[]) {
  try { localStorage.setItem(recordsKey, JSON.stringify(records.slice(-50))); } catch { /* local history is best effort */ }
  window.dispatchEvent(new Event('tracelab:feedback-records'));
}
function updateRecord(id: string, update: Partial<FeedbackRecord>) {
  saveRecords(getFeedbackRecords().map(record => record.id === id ? { ...record, ...update } : record));
}

export class HttpFeedbackService implements FeedbackService {
  constructor(private readonly url = endpoint) {}

  async submit(feedback: Feedback, recordId?: string): Promise<void> {
    const lastSubmit = Number(localStorage.getItem(lastSubmitKey) || 0);
    const elapsed = Date.now() - lastSubmit;
    if (lastSubmit && elapsed < 30_000) throw new FeedbackRequestError(`Please wait ${Math.ceil((30_000 - elapsed) / 1000)} seconds before sending more feedback.`);
    const prior = recordId ? getFeedbackRecords().find(item => item.id === recordId) : undefined;
    const record: FeedbackRecord = prior ?? { id: crypto.randomUUID(), time: new Date().toISOString(), status: 'failed', feedback };
    if (prior) updateRecord(prior.id, { status: 'failed', error: 'Retrying submission.' });
    else saveRecords([...getFeedbackRecords(), record]);
    localStorage.setItem(lastSubmitKey, String(Date.now()));
    const payload = { ...feedback, timestamp: record.time };
    if (!this.url) {
      updateRecord(record.id, { status: 'failed', error: "Feedback isn't connected in this version" });
      throw new FeedbackUnavailableError("Feedback isn't connected in this version");
    }
    let lastError: unknown;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetch(this.url, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload), signal: controller.signal,
        });
        if (!response.ok) throw new FeedbackRequestError(`The feedback server returned HTTP ${response.status}.`);
        updateRecord(record.id, { status: 'sent', error: undefined });
        return;
      } catch (error) {
        lastError = error instanceof DOMException && error.name === 'AbortError'
          ? new FeedbackRequestError('The feedback server took too long to respond (10 second timeout).')
          : error;
      } finally { window.clearTimeout(timeout); }
    }
    const message = lastError instanceof Error ? lastError.message : 'Network error while sending feedback.';
    updateRecord(record.id, { status: 'failed', error: message });
    throw new FeedbackRequestError(`${message} One automatic retry was attempted.`);
  }
}

const feedbackService: FeedbackService = new HttpFeedbackService();

export async function retryFeedbackRecord(id: string): Promise<void> {
  const record = getFeedbackRecords().find(item => item.id === id && item.status === 'failed');
  if (!record) throw new Error('This failed feedback record could not be found.');
  return (feedbackService as HttpFeedbackService).submit(record.feedback, record.id);
}

export function FeedbackHistory() {
  const [records, setRecords] = useState(getFeedbackRecords);
  const [retrying, setRetrying] = useState<string>();
  const [notice, setNotice] = useState('');
  const refresh = () => setRecords(getFeedbackRecords());
  useEffect(() => { window.addEventListener('tracelab:feedback-records', refresh); return () => window.removeEventListener('tracelab:feedback-records', refresh); }, []);
  const retry = async (id: string) => {
    setRetrying(id); setNotice('');
    try { await retryFeedbackRecord(id); setNotice('Feedback was delivered successfully.'); }
    catch (error) { setNotice(error instanceof Error ? error.message : 'Retry failed.'); }
    finally { setRetrying(undefined); refresh(); }
  };
  return <section className="settings-section panel feedback-history"><div className="settings-section-title"><span className="settings-icon"><MessageSquare size={17}/></span><div><h3>Feedback delivery</h3><p>Sent and failed submissions saved on this device.</p></div></div>{notice && <p role="status" className="feedback-history-notice">{notice}</p>}{records.length ? <div className="feedback-record-list">{[...records].reverse().map(record => <div className="feedback-record" key={record.id}><span><b>{record.status === 'sent' ? 'Sent' : 'Failed'}</b><small>{new Date(record.time).toLocaleString()} · {record.feedback.type}</small></span>{record.status === 'failed' && <button className="button button-ghost button-small" disabled={Boolean(retrying)} onClick={() => retry(record.id)}>{retrying === record.id ? 'Retrying…' : 'Retry'}</button>}</div>)}</div> : <p className="feedback-history-empty">No feedback submissions yet.</p>}</section>;
}

export function openFeedback(rating?: number) { window.dispatchEvent(new CustomEvent('tracelab:feedback', { detail: { rating } })); }
export function FeedbackButton({ children = 'Feedback', className = 'button button-ghost' }: { children?: ReactNode; className?: string }) {
  return <button className={className} onClick={() => openFeedback()}><MessageSquare size={15}/>{children}</button>;
}
export function FeedbackPrompt() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem('feedback-prompt-shown')) return;
    sessionStorage.setItem('feedback-prompt-shown', '1'); setVisible(true);
  }, []);
  if (!visible) return null;
  return <div className="feedback-prompt"><span>How was this?</span>{[1, 2, 3, 4, 5].map(n => <button key={n} aria-label={`${n} out of 5`} onClick={() => { setVisible(false); openFeedback(n); }}>{n}</button>)}<button className="feedback-dismiss" aria-label="Dismiss feedback prompt" onClick={() => setVisible(false)}><X size={14}/></button></div>;
}
export function FeedbackHost({ children }: { children: ReactNode }) {
  const [rating, setRating] = useState<number>(); const [open, setOpen] = useState(false);
  useEffect(() => {
    const listener = (event: Event) => { setRating((event as CustomEvent<{ rating?: number }>).detail?.rating); setOpen(true); };
    window.addEventListener('tracelab:feedback', listener); return () => window.removeEventListener('tracelab:feedback', listener);
  }, []);
  return <>{children}{open && <FeedbackDialog initialRating={rating} onClose={() => setOpen(false)}/>}</>;
}

function FeedbackDialog({ initialRating, onClose }: { initialRating?: number; onClose: () => void }) {
  const [type, setType] = useState(''); const [rating, setRating] = useState<number | undefined>(initialRating);
  const [message, setMessage] = useState(''); const [email, setEmail] = useState(''); const [include, setInclude] = useState(true);
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error' | 'offline' | 'fallback'>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({}); const [copied, setCopied] = useState(false); const [website, setWebsite] = useState('');
  const dialog = useRef<HTMLDivElement>(null); const first = useRef<HTMLSelectElement>(null);
  const context = {
    route: location.pathname,
    exampleId: (() => { try { return JSON.parse(localStorage.getItem('tracelab-v1') || '{}').selectedExample || 'none'; } catch { return 'none'; } })(),
    version: '0.1.0', viewport: `${window.innerWidth} × ${window.innerHeight}`,
  };
  const feedback: Feedback = { type, rating, message, email: email || undefined, context: include ? context : undefined };

  useEffect(() => {
    first.current?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onClose(); return; }
      if (event.key === 'Tab' && dialog.current) {
        const nodes = [...dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href]')];
        if (!nodes.length) return;
        const firstNode = nodes[0], lastNode = nodes[nodes.length - 1];
        if (event.shiftKey && document.activeElement === firstNode) { event.preventDefault(); lastNode.focus(); }
        else if (!event.shiftKey && document.activeElement === lastNode) { event.preventDefault(); firstNode.focus(); }
      }
    };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, [onClose]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!['Bug', 'Idea', 'Confusing', 'Praise'].includes(type)) next.type = 'Choose a feedback type.';
    if (message.trim().length < 10) next.message = 'Enter at least 10 characters.';
    else if (message.trim().length > 1000) next.message = 'Keep your message under 1000 characters.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email address.';
    setErrors(next); return !Object.keys(next).length;
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (website) return;
    if (!validate()) return;
    setStatus('submitting');
    try { await feedbackService.submit(feedback); setStatus('success'); }
    catch (error) {
      setErrors(previous => ({ ...previous, submission: error instanceof Error ? error.message : 'Submission failed.' }));
      if (error instanceof FeedbackUnavailableError) setStatus('fallback');
      else if (!navigator.onLine) setStatus('offline');
      else setStatus('error');
    }
  };
  const retry = async () => {
    if (!validate()) return;
    setStatus('submitting');
    try { await feedbackService.submit(feedback); setStatus('success'); }
    catch (error) { setErrors(previous => ({ ...previous, submission: error instanceof Error ? error.message : 'Submission failed.' })); setStatus(error instanceof FeedbackUnavailableError ? 'fallback' : !navigator.onLine ? 'offline' : 'error'); }
  };
  const copy = async () => {
    const text = JSON.stringify(feedback, null, 2);
    try { await navigator.clipboard.writeText(text); setCopied(true); }
    catch { setErrors(previous => ({ ...previous, copy: 'Copy is unavailable here; use the email link instead.' })); }
  };

  return <div className="feedback-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><section className="feedback-dialog" role="dialog" aria-modal="true" aria-labelledby="feedback-title" ref={dialog}>
    <button className="icon-button feedback-close" onClick={onClose} aria-label="Close feedback"><X size={18}/></button>
    {status === 'success' ? <div className="feedback-result"><Check size={28}/><h2 id="feedback-title">Thank you for your feedback.</h2><button className="button button-primary" onClick={() => { setStatus('idle'); setType(''); setRating(undefined); setMessage(''); setEmail(''); }}>Send another</button></div> : <>
      <h2 id="feedback-title">Send feedback</h2><p className="feedback-intro">Help us make TraceLab better.</p>
      <form onSubmit={submit} noValidate>
        <label>Type <select ref={first} value={type} onChange={event => setType(event.target.value)}><option value="">Choose a type</option>{['Bug', 'Idea', 'Confusing', 'Praise'].map(item => <option key={item}>{item}</option>)}</select></label>
        {errors.type && <small className="feedback-error" aria-live="polite">{errors.type}</small>}
        <fieldset><legend>Rating <span>(optional)</span></legend><div className="rating-options">{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} aria-pressed={rating === n} onClick={() => setRating(n)}>{n}</button>)}</div></fieldset>
        <label>Message <textarea value={message} maxLength={1000} onChange={event => setMessage(event.target.value)} aria-describedby="message-count"/></label>
        <div className="feedback-count" id="message-count" aria-live="polite">{message.length}/1000</div>
        {errors.message && <small className="feedback-error" aria-live="polite">{errors.message}</small>}
        <label>Email <span className="feedback-muted">Only if you want a reply</span><input type="email" value={email} onChange={event => setEmail(event.target.value)}/></label>
        {errors.email && <small className="feedback-error" aria-live="polite">{errors.email}</small>}
        <label className="feedback-check"><input type="checkbox" checked={include} onChange={event => setInclude(event.target.checked)}/> Include technical context</label>
        {include && <pre className="feedback-context">{JSON.stringify(context, null, 2)}</pre>}
        <label className="feedback-honeypot" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={event => setWebsite(event.target.value)}/></label>
        <p className="feedback-privacy">We store your message, type, optional rating and email, and selected technical context to review feedback and reply when requested.</p>
        {status === 'fallback' && <div className="feedback-state" role="status">Feedback isn't connected in this version.{errors.copy && <p>{errors.copy}</p>}<div><button type="button" className="button button-ghost" onClick={copy}><Copy size={14}/>{copied ? 'Copied' : 'Copy feedback'}</button><a href={`mailto:?subject=TraceLab%20feedback&body=${encodeURIComponent(message)}`}>Email feedback</a></div></div>}
        {status === 'offline' && <p className="feedback-error" role="status">You're offline, try again when connected.</p>}
        {status === 'error' && <p className="feedback-error" role="alert">We couldn’t submit your feedback. Your text is saved here; please retry. {errors.submission}</p>}
        {status !== 'fallback' && <button type={status === 'error' || status === 'offline' ? 'button' : 'submit'} className="button button-primary feedback-submit" disabled={status === 'submitting'} onClick={status === 'error' || status === 'offline' ? retry : undefined}>{status === 'submitting' ? <><LoaderCircle className="feedback-spin" size={15}/>Submitting…</> : status === 'error' || status === 'offline' ? 'Retry' : 'Send feedback'}</button>}
      </form>
    </>}
  </section></div>;
}
