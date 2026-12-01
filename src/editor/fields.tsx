// Form building blocks. Every field knows its JSON Pointer path in the library,
// so validation problems (which carry paths) show up next to the right field.
import { createContext, useContext, useId, useState, type ReactNode } from "react";
import type { Issue } from "./api";

export type IssueLookup = (path: string) => Issue[];
export const IssuesContext = createContext<IssueLookup>(() => []);

/** What to delete: `remove` edits the library; references in variants are removed with it, as one undo step. */
export type DeleteRequest = { label: string; ids: string[]; remove: (lib: import("../lib/resume").Library) => void; after?: () => void };
export const DeleteContext = createContext<(req: DeleteRequest) => void>(() => {});
export const UsageContext = createContext<Map<string, string[]>>(new Map());

/** Schema messages in plain language. Anything unrecognized is shown as is. */
export function friendly(message: string, path = ""): string {
  const m = message.replace(/^\/[^\s]* /, "");
  if (m.startsWith("must match pattern") && /(Date|\/date)$/.test(path)) return "Use a year (2024) or year and month (2024-12), with a month from 01 to 12.";
  if (m.startsWith("must match pattern") && path.endsWith("/id")) return "Ids use lowercase letters, numbers, dots and hyphens.";
  if (m === "must NOT have fewer than 1 characters") return "Can't be empty.";
  if (m === "must NOT have fewer than 1 items") return "Add at least one.";
  if (m === 'must match format "email"') return "Enter a valid email address.";
  if (m === 'must match format "uri"') return "Enter a full web address, starting with https://";
  if (m.startsWith("must have required property")) return `Missing ${m.match(/'([^']+)'/)?.[1] ?? "a required field"}.`;
  return m;
}

function FieldIssues({ path }: { path?: string }) {
  const lookup = useContext(IssuesContext);
  const list = path ? lookup(path) : [];
  if (!list.length) return null;
  return (
    <ul className="ed-field-issues" role="alert">
      {list.map((i, n) => (
        <li key={n}>{friendly(i.message, i.path)}</li>
      ))}
    </ul>
  );
}

type TextProps = {
  label: string;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  path?: string;
  multiline?: boolean;
  placeholder?: string;
  hint?: string;
  optional?: boolean;
  inputMode?: "text" | "email" | "url";
};

/** Text input. Clearing an optional field removes it from the data. */
export function TextField({ label, value, onChange, path, multiline, placeholder, hint, optional, inputMode = "text" }: TextProps) {
  const id = useId();
  const lookup = useContext(IssuesContext);
  const invalid = path ? lookup(path).length > 0 : false;
  const set = (v: string) => onChange(optional && v === "" ? undefined : v);
  return (
    <div className={`ed-field${invalid ? " is-invalid" : ""}`}>
      <label htmlFor={id}>
        {label}
        {optional && <> <span className="ed-optional">optional</span></>}
      </label>
      {multiline ? (
        <textarea id={id} value={value ?? ""} placeholder={placeholder} rows={Math.max(2, Math.ceil((value ?? "").length / 90))} onChange={(e) => set(e.target.value)} aria-invalid={invalid} />
      ) : (
        <input id={id} type={inputMode === "text" ? "text" : inputMode} value={value ?? ""} placeholder={placeholder} onChange={(e) => set(e.target.value)} aria-invalid={invalid} />
      )}
      {hint && <p className="ed-hint">{hint}</p>}
      <FieldIssues path={path} />
    </div>
  );
}

/** Year ("2023") or month ("2024-12"). Leave "To" empty for a current role. */
export function DateField(props: Omit<TextProps, "placeholder" | "multiline">) {
  return <TextField {...props} placeholder="YYYY or YYYY-MM" />;
}

/** A list of short strings (skill keywords, tools), one input each. */
export function StringList({ label, values, onChange, path, addLabel = "Add" }: { label: string; values: string[]; onChange: (v: string[]) => void; path: string; addLabel?: string }) {
  return (
    <div className="ed-field">
      <span className="ed-label">{label}</span>
      <ul className="ed-stringlist">
        {values.map((v, i) => (
          <li key={i}>
            <input aria-label={`${label} ${i + 1}`} value={v} onChange={(e) => onChange(values.map((x, j) => (j === i ? e.target.value : x)))} />
            <IconButton label="Remove" onClick={() => onChange(values.filter((_, j) => j !== i))}>×</IconButton>
          </li>
        ))}
      </ul>
      <AddRow placeholder={`New ${label.toLowerCase().replace(/s$/, "")}`} buttonLabel={addLabel} onAdd={(t) => onChange([...values, t])} />
      <FieldIssues path={path} />
    </div>
  );
}

/** Type a first value, then Add: new items get their id from it (ids never change later). */
export function AddRow({ placeholder, buttonLabel = "Add", onAdd, multiline }: { placeholder: string; buttonLabel?: string; onAdd: (text: string) => void; multiline?: boolean }) {
  const [text, setText] = useState("");
  const add = () => {
    const t = text.trim();
    if (!t) return;
    onAdd(t);
    setText("");
  };
  return (
    <div className="ed-addrow">
      {multiline ? (
        <textarea aria-label={placeholder.replace(/\s*\(.*\)$/, "")} value={text} placeholder={placeholder} rows={2} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.metaKey || e.ctrlKey) && add()} />
      ) : (
        <input aria-label={placeholder.replace(/,.*$/, "")} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} />
      )}
      <button type="button" className="ed-btn" onClick={add} disabled={!text.trim()}>
        {buttonLabel}
      </button>
    </div>
  );
}

export function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button type="button" className="ed-icon" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

/** Move up, move down, delete: for any item in a list. */
export function ItemTools({ index, count, onMove, onDelete, deleteLabel }: { index: number; count: number; onMove: (to: number) => void; onDelete: () => void; deleteLabel: string }) {
  return (
    <span className="ed-itemtools">
      <IconButton label="Move up" onClick={() => onMove(index - 1)} disabled={index === 0}>↑</IconButton>
      <IconButton label="Move down" onClick={() => onMove(index + 1)} disabled={index === count - 1}>↓</IconButton>
      <IconButton label={deleteLabel} onClick={onDelete}>×</IconButton>
    </span>
  );
}

/** Which variants include an item. */
export function UsedBy({ id }: { id: string }) {
  const usage = useContext(UsageContext);
  const titles = usage.get(id) ?? [];
  return titles.length ? (
    <span className="ed-usedby" title={`Used by: ${titles.join(", ")}`}>
      {titles.map((t) => (
        <span key={t} className="ed-chip">{t}</span>
      ))}
    </span>
  ) : (
    <span className="ed-usedby"><span className="ed-chip is-unused">not used</span></span>
  );
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(from, 1);
  copy.splice(to, 0, item);
  return copy;
}

export function Card({ title, actions, children, id }: { title: ReactNode; actions?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section className="ed-card" id={id}>
      <header className="ed-card-head">
        <h3>{title}</h3>
        {actions}
      </header>
      {children}
    </section>
  );
}
