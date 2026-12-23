'use client';

import { TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';
import { parseAddress } from '@/lib/server/address';
import { checkServer, ServerError, signIn, signOut, type ServerErrorKind } from '@/lib/server/api';
import { errorMessage, NOTICES } from '@/lib/server/messages';
import { getSession, reportRevokeNeeded, saveSession, useSession } from '@/lib/server/session';

type Field = 'url' | 'password';
type State =
  | { status: 'idle' }
  | { status: 'running' }
  | { status: 'invalid'; field: Field; message: string }
  | { status: 'failed'; message: string };

const IDLE: State = { status: 'idle' };
/** What the address check finds wrong with the address itself. */
const ADDRESS_FAULTS: ReadonlySet<ServerErrorKind> = new Set(['unreachable', 'not-heliolytics', 'blocked']);
const inputClass = 'h-12 rounded-lg border-dim bg-bg px-4 text-base md:text-base dark:bg-bg';

/** Server commands in the text are set in the mono font. */
function Message({ text }: { text: string }) {
  return text
    .split(/(\.\/heliolytics (?:update|password|devices|revoke ID))/)
    .map((part, index) =>
      index % 2 ? (
        <code key={index} className="font-mono">
          {part}
        </code>
      ) : (
        part
      ),
    );
}

function Problem({ text }: { text: string }) {
  return (
    <p className="flex items-start gap-2 text-label">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-acx" />
      <span className="min-w-0">
        <Message text={text} />
      </span>
    </p>
  );
}

/** The label, the input and the error under it. The alert region stays mounted so that a new error is announced. */
function FormField({ id, label, error, children }: { id: string; label: string; error: string | null; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-body font-medium">
        {label}
      </label>
      {children}
      <div id={`${id}-error`} role="alert" className="min-h-5">
        {error && <Problem text={error} />}
      </div>
    </div>
  );
}

function describe(id: string, error: string | null) {
  return { id, 'aria-invalid': error !== null, 'aria-describedby': `${id}-error`, className: inputClass };
}

export function ConnectForm() {
  const urlRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const run = useRef<AbortController | null>(null);
  const [state, setState] = useState(IDLE);
  const [visible, setVisible] = useState(false);
  const notice = useSession()?.notice;

  const running = state.status === 'running';
  const errorOf = (field: Field) => (state.status === 'invalid' && state.field === field ? state.message : null);
  const urlError = errorOf('url');
  const passwordError = errorOf('password');

  useEffect(() => {
    const url = urlRef.current!;
    if (!url.value) url.value = getSession().url ?? '';
    (url.value ? passwordRef : urlRef).current!.focus();
    // Leaving the page cancels a connection that is under way.
    return () => run.current?.abort();
  }, []);

  function invalid(field: Field, message: string) {
    setState({ status: 'invalid', field, message });
    (field === 'url' ? urlRef : passwordRef).current!.focus();
  }

  async function connect(url: string, password: string) {
    const attempt = new AbortController();
    run.current = attempt;
    setState({ status: 'running' });
    let checked = false;
    try {
      await checkServer(url, attempt.signal);
      checked = true;
      // Not cancellable: the server may already have made the token, which then has to be cancelled.
      const session = await signIn(url, password);
      if (attempt.signal.aborted) await signOut(session).catch(reportRevokeNeeded);
      else saveSession(session);
    } catch (error) {
      if (attempt.signal.aborted) return;
      const failure = error instanceof ServerError ? error : new ServerError('failed');
      const message = errorMessage(failure);
      if (failure.kind === 'wrong-password') {
        passwordRef.current!.value = '';
        return invalid('password', message);
      }
      if (!checked && ADDRESS_FAULTS.has(failure.kind)) return invalid('url', message);
      setState({ status: 'failed', message });
    } finally {
      run.current = null;
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    // A second click or Enter must not sign in twice.
    if (run.current) return;
    const address = parseAddress(urlRef.current!.value);
    if ('problem' in address) return invalid('url', address.problem);
    const password = passwordRef.current!.value;
    if (!password) return invalid('password', 'Enter your password.');
    void connect(address.url, password);
  }

  // The inputs have no names, so a submit before the page is interactive sends nothing.
  return (
    <form noValidate onSubmit={submit} onChange={() => setState(IDLE)} className="flex w-full flex-col gap-4">
      <div role="status" className="empty:-mb-4">
        {notice && (
          <p className="rounded-lg border border-line bg-card px-4 py-3 text-label">
            <Message text={NOTICES[notice]} />
          </p>
        )}
      </div>

      <FormField id="server-url" label="Server URL" error={urlError}>
        <Input
          ref={urlRef}
          {...describe('server-url', urlError)}
          readOnly={running}
          type="url"
          autoComplete="url"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="https://heliolytics.example.com"
        />
      </FormField>

      <FormField id="password" label="Password" error={passwordError}>
        <div className="relative">
          <Input
            ref={passwordRef}
            {...describe('password', passwordError)}
            readOnly={running}
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            className={`${inputClass} pr-20`}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-controls="password"
            onClick={() => setVisible(!visible)}
            className="absolute top-2 right-2 rounded-md text-mut"
          >
            {visible ? 'Hide' : 'Show'}
          </Button>
        </div>
      </FormField>

      <div role="alert" className="empty:-mb-4">
        {state.status === 'failed' && <Problem text={state.message} />}
      </div>
      <Button type="submit" size="lg" className="w-full">
        {running ? 'Connecting…' : 'Connect'}
      </Button>
      <p role="status" className="sr-only">
        {running && 'Connecting to your server.'}
      </p>
    </form>
  );
}
