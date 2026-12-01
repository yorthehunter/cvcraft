// Per-variant forms (phase 1): sections with display labels, and style.
// Display labels show in designed outputs; ATS outputs always print the
// section type's fixed heading (D-068). Style stays inside the curated system (D-070).
import { useId, useRef, type MutableRefObject } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Library, Variant, VariantSection } from "../lib/resume";
import { SECTION_TYPES } from "../../core/sections.mjs";
import { THEMES, DESIGNED_THEMES, DEFAULT_THEME, FONT_PAIRS, SIZES, DENSITIES, PALETTE, accentHex } from "../../core/themes.mjs";
import type { Issue } from "./api";
import { Card, IconButton, friendly } from "./fields";

export type EditVariant = (fn: (v: Variant) => void, opts?: { step?: boolean }) => void;

function VariantIssues({ issues, prefix }: { issues: Issue[]; prefix: string }) {
  const list = issues.filter((i) => i.path === prefix || i.path.startsWith(prefix + "/"));
  if (!list.length) return null;
  return (
    <ul className="ed-field-issues" role="alert">
      {list.map((i, n) => <li key={n}>{friendly(i.message, i.path)}</li>)}
    </ul>
  );
}

/** Library items available for a new section of each type. */
function defaultSection(type: string, lib: Library): VariantSection | null {
  const def = (SECTION_TYPES as any)[type];
  const heading = def.suggestions[0] ?? def.atsHeading;
  if (type === "summary") return lib.summaries?.[0] ? { type: "summary", heading, ref: lib.summaries[0].id } : null;
  if (type === "custom") return lib.customSections?.[0] ? { type: "custom", heading: "Additional Information", ref: lib.customSections[0].id } : null;
  const store = (lib as any)[def.store] as unknown[] | undefined;
  return store?.length ? ({ type, heading } as VariantSection) : null;
}

type Indexed = { s: VariantSection; i: number };
type OnHighlight = (type: string, index: number, scroll?: boolean) => void;
/** Shared by both column lists: whether a drag is under way, and when the last one ended. */
type DragState = MutableRefObject<{ active: boolean; endedAt: number }>;
/** A mouse drag ends in a mouse-up, which the browser turns into a click on whatever card is under the pointer. */
const CLICK_AFTER_DRAG_MS = 300;

/**
 * One section card. Hover or focus outlines the section in the preview; a click
 * anywhere on the card (or the Show button, for keyboards) also scrolls the
 * preview to it. Drag by the handle to reorder; with a keyboard, focus the
 * handle, Space to pick up, arrows to move, Space to drop. While a drag is under
 * way, hovering other cards doesn't outline them, and the click that ends a
 * drag doesn't count as a click on the card.
 */
function SectionCard({ s, i, sortId, listId, edit, issues, onHighlight, drag }: Indexed & { sortId: string; listId: string; edit: EditVariant; issues: Issue[]; onHighlight: OnHighlight; drag: DragState }) {
  const def = (SECTION_TYPES as any)[s.type];
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: sortId });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`ed-section-row${isDragging ? " is-dragging" : ""}`}
      onMouseEnter={() => !drag.current.active && onHighlight(s.type, i)}
      onFocusCapture={() => !drag.current.active && onHighlight(s.type, i)}
      onClick={() => {
        if (drag.current.active || Date.now() - drag.current.endedAt < CLICK_AFTER_DRAG_MS) return;
        onHighlight(s.type, i, true);
      }}
    >
      <button type="button" ref={setActivatorNodeRef} className="ed-drag" aria-label={`Reorder ${s.heading}`} {...attributes} {...listeners} onClick={(e) => e.stopPropagation()}>
        <span aria-hidden="true">⠿</span>
      </button>
      <span className="ed-section-type">{s.type}</span>
      <label className="ed-section-label">
        <span className="ed-visually-hidden">Display label for {def.atsHeading}</span>
        <input list={`${listId}-${s.type}`} value={s.heading} onChange={(e) => edit((v) => void (v.sections[i].heading = e.target.value))} />
        <datalist id={`${listId}-${s.type}`}>{def.suggestions.map((x: string) => <option key={x} value={x} />)}</datalist>
      </label>
      <span className="ed-section-ats" title="Printed in ATS outputs">ATS: {def.atsHeading}</span>
      <span className="ed-itemtools" onClick={(e) => e.stopPropagation()}>
        <IconButton label={`Show ${s.heading} in the preview`} onClick={() => onHighlight(s.type, i, true)}>◎</IconButton>
        <IconButton label={`Remove ${s.heading}`} onClick={() => edit((v) => void (v.sections = v.sections.filter((_, j) => j !== i)), { step: true })}>×</IconButton>
      </span>
      <VariantIssues issues={issues} prefix={`/sections/${i}`} />
    </li>
  );
}

/**
 * A sortable list of section cards. In two-column mode there's one per column,
 * and a drag reorders only that column: its sections trade places among the
 * slots they already hold in the overall order, so the one-column order (ATS,
 * print simplified) of the other column stays put.
 */
function SectionList({ list, name, listId, edit, issues, onHighlight, drag }: { list: Indexed[]; name: string; listId: string; edit: EditVariant; issues: Issue[]; onHighlight: OnHighlight; drag: DragState }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  // Ids follow the section, not its position, so React moves the card's element
  // (and anything focused inside it) along with the section.
  const seen = new Map<string, number>();
  const ids = list.map(({ s }) => {
    const base = `${name}:${s.type}:${"ref" in s ? s.ref : ""}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return n ? `${base}:${n}` : base;
  });
  // A mouse drag leaves the handle focused, which reads as the card being active
  // after the drop. Keyboard drags keep focus so you can keep going.
  const endDrag = ({ activatorEvent }: { activatorEvent: Event }) => {
    drag.current = { active: false, endedAt: Date.now() };
    if (!(activatorEvent instanceof KeyboardEvent)) (document.activeElement as HTMLElement | null)?.blur();
  };
  const onDragStart = ({ active }: DragStartEvent) => {
    drag.current.active = true;
    const item = list[ids.indexOf(String(active.id))];
    if (item) onHighlight(item.s.type, item.i); // outline the section being moved, without scrolling
  };
  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    endDrag(event);
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    const slots = list.map(({ i }) => i);
    const moved = arrayMove(list.map(({ s }) => s), from, to);
    edit((v) => {
      const next = [...v.sections];
      slots.forEach((slot, k) => (next[slot] = moved[k]));
      v.sections = next;
    }, { step: true });
    onHighlight(list[from].s.type, slots[to]); // keep the outline on the moved section, at its new place
  };
  const label = (id: string | number) => list[ids.indexOf(String(id))]?.s.heading ?? "section";
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={endDrag}
      accessibility={{ announcements: {
        onDragStart: ({ active }) => `Picked up ${label(active.id)}.`,
        onDragOver: ({ active, over }) => (over ? `${label(active.id)} is now at position ${ids.indexOf(String(over.id)) + 1} of ${ids.length}.` : ""),
        onDragEnd: ({ active, over }) => (over ? `Dropped ${label(active.id)} at position ${ids.indexOf(String(over.id)) + 1} of ${ids.length}.` : `Dropped ${label(active.id)}.`),
        onDragCancel: ({ active }) => `Cancelled. ${label(active.id)} stays where it was.`,
      } }}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ol className="ed-sections">
          {list.map(({ s, i }, k) => (
            <SectionCard key={ids[k]} sortId={ids[k]} s={s} i={i} listId={listId} edit={edit} issues={issues} onHighlight={onHighlight} drag={drag} />
          ))}
        </ol>
      </SortableContext>
    </DndContext>
  );
}

export function SectionsForm({ lib, variant, edit, issues, onHighlight }: { lib: Library; variant: Variant; edit: EditVariant; issues: Issue[]; onHighlight: OnHighlight }) {
  const listId = useId();
  const drag: DragState = useRef({ active: false, endedAt: 0 });
  const present = new Set(variant.sections.map((s) => s.type));
  const addable = Object.keys(SECTION_TYPES).filter((t) => (t === "custom" || !present.has(t as any)) && defaultSection(t, lib));
  const missingRequired = Object.entries(SECTION_TYPES).filter(([t, d]: any) => d.required && !present.has(t as any)).map(([, d]: any) => d.atsHeading);
  const twoColumns = (THEMES as any)[variant.theme ?? DEFAULT_THEME].layout === "columns";
  const indexed = variant.sections.map((s, i) => ({ s, i }));
  const regionOf = (s: VariantSection) => (SECTION_TYPES as any)[s.type].region as "main" | "side";
  const atsOrder = variant.sections.map((s) => (SECTION_TYPES as any)[s.type].atsHeading).join(", ");
  const common = { listId, edit, issues, onHighlight, drag };

  return (
    <>
      <Card title={<>Sections <span className="ed-chip">{variant.title}</span></>}>
        <p className="ed-hint">Labels show in the designed version; the ATS version always prints the standard heading on the right. Hover a section to outline it in the preview, click it to scroll there, and drag ⠿ to reorder.</p>
        {twoColumns ? (
          <>
            <h4 className="ed-column-head">Main column</h4>
            <SectionList name="main" list={indexed.filter(({ s }) => regionOf(s) === "main")} {...common} />
            <h4 className="ed-column-head is-side">Side column</h4>
            <SectionList name="side" list={indexed.filter(({ s }) => regionOf(s) === "side")} {...common} />
            <p className="ed-hint">Each section's column is set by its type. The ATS and print-simplified versions use one column, in this order: {atsOrder}.</p>
          </>
        ) : (
          <SectionList name="all" list={indexed} {...common} />
        )}
        {missingRequired.length > 0 && <p className="ed-warn">Missing {missingRequired.join(" and ")}: applicant tracking systems expect {missingRequired.length > 1 ? "them" : "it"}.</p>}
        {addable.length > 0 && (
          <div className="ed-addrow">
            <select aria-label="Add a section" defaultValue="" onChange={(e) => {
              const t = e.target.value;
              e.target.value = "";
              const sec = t && defaultSection(t, lib);
              if (sec) edit((v) => void v.sections.push(sec), { step: true });
            }}>
              <option value="" disabled>Add a section…</option>
              {addable.map((t) => <option key={t} value={t}>{(SECTION_TYPES as any)[t].atsHeading}{twoColumns ? ` (${(SECTION_TYPES as any)[t].region === "main" ? "main" : "side"} column)` : ""}</option>)}
            </select>
          </div>
        )}
      </Card>
    </>
  );
}

export function StyleForm({ variant, edit, issues }: { variant: Variant; edit: EditVariant; issues: Issue[] }) {
  const style = variant.style ?? {};
  const setStyle = (key: string, value: string | undefined) =>
    edit((v) => {
      const next = { ...(v.style ?? {}) } as Record<string, string>;
      if (value === undefined || value === "") delete next[key];
      else next[key] = value;
      if (Object.keys(next).length) v.style = next as any;
      else delete v.style;
    }, { step: true });
  const custom = style.accent?.startsWith("#") ? style.accent : "";
  const ratio = (() => {
    const hex = accentHex(style.accent);
    if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return null;
    const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 1.05 / (0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2] + 0.05);
  })();
  const Choice = ({ label, value, options, onChange, def }: { label: string; value?: string; options: Record<string, { title: string; description?: string }>; onChange: (v: string | undefined) => void; def: string }) => (
    <fieldset className="ed-choice">
      <legend>{label}</legend>
      {Object.entries(options).map(([key, o]) => (
        <label key={key} className={`ed-choice-opt${(value ?? def) === key ? " is-on" : ""}`}>
          <input type="radio" name={label} checked={(value ?? def) === key} onChange={() => onChange(key === def ? undefined : key)} />
          <span>{o.title}</span>
          {o.description && <small>{o.description}</small>}
        </label>
      ))}
    </fieldset>
  );
  return (
    <>
      <Card title={<>Style <span className="ed-chip">{variant.title}</span></>}>
        <p className="ed-hint">Applies to the designed version (web, phone, print, designed PDF). The ATS version keeps its fixed layout.</p>
        <Choice label="Layout" value={variant.theme} def={DEFAULT_THEME}
          options={Object.fromEntries(DESIGNED_THEMES.map((t) => [t, (THEMES as any)[t]]))}
          onChange={(t) => edit((v) => { if (t) v.theme = t as any; else delete v.theme; }, { step: true })} />
        <Choice label="Fonts" value={style.fontPair} def="archivo" options={FONT_PAIRS as any} onChange={(v) => setStyle("fontPair", v)} />
        <Choice label="Size" value={style.size} def="regular" options={SIZES as any} onChange={(v) => setStyle("size", v)} />
        <Choice label="Spacing" value={style.density} def="regular" options={DENSITIES as any} onChange={(v) => setStyle("density", v)} />
        <fieldset className="ed-choice">
          <legend>Accent</legend>
          <div className="ed-swatches">
            <button type="button" className={`ed-swatch${!style.accent ? " is-on" : ""}`} onClick={() => setStyle("accent", undefined)} aria-pressed={!style.accent}>Theme default</button>
            {Object.entries(PALETTE).map(([key, p]: any) => (
              <button type="button" key={key} className={`ed-swatch${style.accent === key ? " is-on" : ""}`} aria-pressed={style.accent === key} onClick={() => setStyle("accent", key)}>
                <span className="ed-swatch-dot" style={{ background: p.hex }} aria-hidden="true" />{p.title}
              </button>
            ))}
          </div>
          <label className="ed-custom-accent">
            Custom
            <input type="text" placeholder="#00756a" defaultValue={custom} key={custom} onBlur={(e) => setStyle("accent", e.target.value.trim() || undefined)} onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()} />
          </label>
          {ratio !== null && <p className={`ed-hint${ratio < 4.5 ? " is-bad" : ""}`}>Contrast on white: {ratio.toFixed(1)}:1 {ratio < 4.5 ? "(needs 4.5:1 for text)" : "✓"}</p>}
          <VariantIssues issues={issues} prefix="/style" />
        </fieldset>

      </Card>
    </>
  );
}
