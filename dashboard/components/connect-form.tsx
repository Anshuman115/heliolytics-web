'use client';

import { TriangleAlert } from 'lucide-react';
import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Button } from '@shared/components/ui/button';
import { Input } from '@shared/components/ui/input';

type Field = 'url' | 'password';
type Result = { status: 'idle' } | { status: 'invalid'; field: Field; message: string } | { status: 'unavailable' };

const IDLE: Result = { status: 'idle' };
const inputClass = 'h-12 rounded-lg border-dim bg-bg px-4 text-base md:text-base dark:bg-bg';

function problemWith(url: string, password: string): Result {
  if (!url) return { status: 'invalid', field: 'url', message: 'Enter your server URL.' };
  if (!/^https:\/\//i.test(url)) return { status: 'invalid', field: 'url', message: 'Use an address that starts with https://.' };
  if (!password) return { status: 'invalid', field: 'password', message: 'Enter your password.' };
  return { status: 'unavailable' };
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
        {error && (
          <p className="flex items-start gap-2 text-label">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-acx" />
            <span className="min-w-0">{error}</span>
          </p>
        )}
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
  const [result, setResult] = useState<Result>(IDLE);
  const [visible, setVisible] = useState(false);

  const errorOf = (field: Field) => (result.status === 'invalid' && result.field === field ? result.message : null);
  const urlError = errorOf('url');
  const passwordError = errorOf('password');

  function submit(event: FormEvent) {
    event.preventDefault();
    const next = problemWith(urlRef.current!.value.trim(), passwordRef.current!.value);
    setResult(next);
    if (next.status === 'invalid') (next.field === 'url' ? urlRef : passwordRef).current!.focus();
  }

  // The inputs have no names, so a submit before the page is interactive sends nothing.
  return (
    <form noValidate onSubmit={submit} onChange={() => setResult(IDLE)} className="flex w-full flex-col gap-4">
      <FormField id="server-url" label="Server URL" error={urlError}>
        <Input
          ref={urlRef}
          {...describe('server-url', urlError)}
          type="url"
          autoFocus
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

      <Button type="submit" size="lg" className="w-full">
        Connect
      </Button>
      <p role="status" className="text-label empty:-mt-4">
        {result.status === 'unavailable' && 'Connecting is not available yet.'}
      </p>
    </form>
  );
}
