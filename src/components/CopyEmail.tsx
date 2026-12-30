import { person } from '../content.ts';
import { useCopy } from '../lib/hooks.ts';

export function CopyEmail({ large = false }: { large?: boolean }) {
  const [state, copy] = useCopy(person.email);
  return (
    <span className={large ? 'email large' : 'email'}>
      <a className="text-link" href={`mailto:${person.email}`}>{large ? person.email : 'Email'}</a>
      <button className="copy" onClick={copy} aria-label={`Copy ${person.email}`} data-state={state}>
        {large && <span>{state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy blocked' : 'Copy'}</span>}
        <svg viewBox="0 0 24 24" aria-hidden="true">{state === 'copied' ? <path d="m5 12.5 4.5 4.5L19 7.5" /> : <><rect x="8.5" y="8.5" width="11" height="11" rx="1.5" /><path d="M15.5 8.5V5.500a1 1 0 0 0-1-1h-9a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h3" /></>}</svg>
      </button>
      <span className="sr-only" role="status">{state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Could not copy. Select the address instead.' : ''}</span>
    </span>
  );
}
