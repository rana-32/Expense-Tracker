import { forwardRef, useId } from 'react';
import { AlertCircle } from 'lucide-react';

const fieldBase =
  'w-full rounded-field border bg-surface text-text transition-colors duration-150 ' +
  'placeholder:text-text-subtle disabled:opacity-60 disabled:cursor-not-allowed';

function stateClasses(hasError) {
  return hasError
    ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/25 outline-none'
    : 'border-border-strong hover:border-border-strong focus:border-primary focus:ring-2 focus:ring-primary-ring outline-none';
}

export function Field({ label, htmlFor, error, hint, required, children, className = '' }) {
  return (
    <div className={['flex flex-col gap-1.5', className].filter(Boolean).join(' ')}>
      {label ? (
        <label htmlFor={htmlFor} className="text-sm font-medium text-text">
          {label}
          {required ? <span className="ml-0.5 text-danger" aria-hidden="true">*</span> : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-xs font-medium text-danger" role="alert">
          <AlertCircle size={12} aria-hidden="true" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ error, className = '', ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      {...props}
      className={['h-9 px-3 text-base', fieldBase, stateClasses(Boolean(error)), className]
        .filter(Boolean)
        .join(' ')}
    />
  );
});

export const Select = forwardRef(function Select({ error, className = '', children, ...props }, ref) {
  return (
    <select
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      {...props}
      className={['h-9 px-2.5 text-base cursor-pointer', fieldBase, stateClasses(Boolean(error)), className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ error, className = '', ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={error ? 'true' : undefined}
      {...props}
      className={['px-3 py-2 text-base resize-y min-h-[68px]', fieldBase, stateClasses(Boolean(error)), className]
        .filter(Boolean)
        .join(' ')}
    />
  );
});

export function AmountInput({ error, className = '', ...props }) {
  return (
    <div className="relative">
      <span
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-text-subtle"
        aria-hidden="true"
      >
        ৳
      </span>
      <input
        inputMode="decimal"
        {...props}
        aria-invalid={error ? 'true' : undefined}
        className={[
          'h-9 pl-8 pr-3 text-base tabular',
          fieldBase,
          stateClasses(Boolean(error)),
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    </div>
  );
}

export function useFieldIds(id) {
  const generated = useId();
  const base = id || generated;
  return { inputId: base, errorId: `${base}-error` };
}