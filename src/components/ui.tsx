import { useState, type ReactNode } from 'react';
import { parseColor } from '../lib/color';

export const Logo = () => <img src="/favicon.svg" alt="" width="28" height="28" />;

export function PageHead({ eyebrow, title, children, actions }: { eyebrow: string; title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="head">
      <div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{children && <p className="lede">{children}</p>}</div>
      {actions && <div className="row">{actions}</div>}
    </div>
  );
}

/** Picker plus text field accepting HEX, rgb() or hsl(). Invalid text never reaches the palette. */
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const bad = draft !== null && !parseColor(draft);
  return (
    <div className="colorfield">
      <input type="color" aria-label={`${label} picker`} value={value.toLowerCase()} onChange={(e) => { setDraft(null); onChange(e.target.value.toUpperCase()); }} />
      <input
        type="text" aria-label={`${label} value`} aria-invalid={bad} spellCheck={false} value={draft ?? value}
        onChange={(e) => { setDraft(e.target.value); const hex = parseColor(e.target.value); if (hex && e.target.value.replace('#', '').length >= 6) onChange(hex); }}
        onBlur={() => { const hex = draft && parseColor(draft); if (hex) onChange(hex); setDraft(null); }}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
      />
      {bad && <small className="error">Use #1F6F5B, rgb(31, 111, 91) or hsl(165, 56%, 28%)</small>}
    </div>
  );
}

export const Badge = ({ pass, children }: { pass: boolean; children: ReactNode }) => (
  <span className={`badge ${pass ? 'pass' : 'fail'}`}>{pass ? '✓' : '✕'} {children}</span>
);
