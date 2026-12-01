// CVCraft editor shell: navigation, the form for what's selected, a problems
// panel, delete confirmation and a live preview of the real page (M2b). Phase 1
// adds per-version sections (display labels, ATS headings) and style, preview
// views (designed, print simplified, ATS, phone) and section highlighting.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Library, Variant } from "../lib/resume";
import type { Issue } from "./api";
import { AddRow, DeleteContext, IssuesContext, ItemTools, UsageContext, friendly, move, type DeleteRequest } from "./fields";
import { CoursesForm, EducationForm, ProfileForm, SkillsForm, SummariesForm, ToolsForm, WorkForm, type Edit } from "./forms";
import { explicitRefs, idsWithin, newId, removeRefs, selectionForPath, usage, type Selection } from "./model";
import { useEditorData, type SaveStatus } from "./useEditorData";
import { SectionsForm, StyleForm, type EditVariant } from "./variantForms";

/** A section to outline in the preview; type "" clears. `scroll` moves the preview to it. */
type Highlight = { type: string; index: number; scroll: boolean; n: number };

const STATUS_TEXT: Record<SaveStatus, string> = {
  loading: "Loading…",
  saved: "Saved",
  pending: "Editing…",
  saving: "Saving…",
  invalid: "Not saved: fix the problems below",
  error: "Couldn't save",
};

export default function Editor({ base }: { base: string }) {
  const data = useEditorData();
  const { doc, update, issues } = data;
  const [sel, setSel] = useState<Selection>({ kind: "sections" });
  const [variantId, setVariantId] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [pending, setPending] = useState<(DeleteRequest & { variantIds: string[] }) | null>(null);

  const edit: Edit = useCallback((fn, opts) => update((d) => fn(d.library), opts), [update]);
  const vid = doc && variantId && doc.variants[variantId] ? variantId : doc ? Object.keys(doc.variants)[0] : null;
  const editVariant: EditVariant = useCallback((fn, opts) => { if (vid) update((d) => fn(d.variants[vid]), opts); }, [update, vid]);
  const variantIssues = useMemo(() => [...issues.errors, ...issues.warnings].filter((i) => i.file === `variants/${vid}.json`), [issues, vid]);
  // Hover and focus highlight without moving the preview; clicking a card (or its
  // Show button) also scrolls to it. Re-sent every time, so the preview recovers
  // if it reloaded in between.
  const onHighlight = useCallback((type: string, index: number, scroll = false) => setHighlight((h) => ({ type, index, scroll, n: (h?.n ?? 0) + 1 })), []);
  // Leaving Sections & labels clears the highlight and returns the preview to the
  // top (type "" means clear).
  useEffect(() => {
    if (sel.kind !== "sections") setHighlight((h) => (h && h.type ? { type: "", index: -1, scroll: true, n: h.n + 1 } : h));
  }, [sel.kind]);

  // Problems for library fields, by JSON Pointer path.
  const libraryIssues = useMemo(() => [...issues.errors, ...issues.warnings].filter((i) => i.file === "library.json"), [issues]);
  const lookup = useCallback((path: string) => libraryIssues.filter((i) => i.path === path), [libraryIssues]);
  const used = useMemo(() => (doc ? usage(doc.library, doc.variants) : new Map()), [doc]);

  // One update for the library and every variant that names the item, so a
  // delete is a single undo step and never leaves a dangling reference.
  const runDelete = useCallback(
    (req: DeleteRequest, variantIds: string[]) => {
      update((d) => {
        req.remove(d.library);
        for (const id of variantIds) d.variants[id] = removeRefs(d.variants[id], req.ids);
      }, { step: true });
      req.after?.();
    },
    [update],
  );

  const requestDelete = useCallback(
    (req: DeleteRequest) => {
      if (!doc) return;
      const variantIds = explicitRefs(doc.variants, req.ids);
      if (!variantIds.length) return runDelete(req, []);
      setPending({ ...req, variantIds });
    },
    [doc, runDelete],
  );

  const confirmDelete = () => {
    if (!pending) return;
    runDelete(pending, pending.variantIds);
    setPending(null);
  };

  // Undo/redo with ⌘Z / ⇧⌘Z when not typing in a field (fields keep their own undo).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea");
      if (typing || !(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== "z") return;
      e.preventDefault();
      e.shiftKey ? data.redo() : data.undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [data]);

  if (data.loadError) return <div className="ed-fatal">Couldn't load the resume data: {data.loadError}</div>;
  if (!doc) return <div className="ed-fatal">Loading…</div>;
  const lib = doc.library;

  return (
    <IssuesContext.Provider value={lookup}>
      <UsageContext.Provider value={used}>
        <DeleteContext.Provider value={requestDelete}>
          <div className="ed-app">
            <TopBar status={data.status} savedAt={data.savedAt} canUndo={data.canUndo} canRedo={data.canRedo} onUndo={data.undo} onRedo={data.redo} errorCount={issues.errors.length} />
            <Nav lib={lib} sel={sel} setSel={setSel} edit={edit} issues={libraryIssues} requestDelete={requestDelete}
              variants={doc.variants} vid={vid} setVid={setVariantId} variantIssueCount={variantIssues.length} />
            <main className="ed-main" aria-label="Edit">
              {sel.kind === "sections" && vid && <SectionsForm lib={lib} variant={doc.variants[vid]} edit={editVariant} issues={variantIssues} onHighlight={onHighlight} />}
              {sel.kind === "style" && vid && <StyleForm variant={doc.variants[vid]} edit={editVariant} issues={variantIssues} />}
              {sel.kind === "profile" && <ProfileForm lib={lib} edit={edit} />}
              {sel.kind === "summaries" && <SummariesForm lib={lib} edit={edit} />}
              {sel.kind === "work" && <WorkForm lib={lib} edit={edit} index={sel.index} />}
              {sel.kind === "education" && <EducationForm lib={lib} edit={edit} />}
              {sel.kind === "skills" && <SkillsForm lib={lib} edit={edit} />}
              {sel.kind === "tools" && <ToolsForm lib={lib} edit={edit} />}
              {sel.kind === "development" && <CoursesForm lib={lib} edit={edit} />}
              <Problems issues={[...issues.errors.map((i) => ({ ...i, level: "error" as const })), ...issues.warnings.map((i) => ({ ...i, level: "warning" as const })), ...issues.info.map((i) => ({ ...i, level: "info" as const }))]} onGo={(file, path) => {
                if (file.startsWith("variants/")) { setVariantId(file.slice(9, -5)); setSel({ kind: path.startsWith("/style") ? "style" : "sections" }); }
                else setSel(selectionForPath(path));
              }} />
            </main>
            {vid && <Preview base={base} variantIds={Object.keys(doc.variants)} titles={Object.fromEntries(Object.entries(doc.variants).map(([id, v]) => [id, v.title]))} vid={vid} setVid={setVariantId} highlight={highlight} />}
            {pending && (
              <div className="ed-modal" role="dialog" aria-modal="true" aria-labelledby="ed-del-title">
                <div className="ed-modal-box">
                  <h2 id="ed-del-title">Delete {pending.label}?</h2>
                  <p>It's picked by name in {pending.variantIds.length === 1 ? "this variant" : "these variants"}, so it will be removed there too:</p>
                  <ul>{pending.variantIds.map((id) => <li key={id}>{doc.variants[id]?.title ?? id}</li>)}</ul>
                  <p className="ed-hint">You can undo this.</p>
                  <div className="ed-modal-actions">
                    <button type="button" className="ed-btn" onClick={() => setPending(null)} autoFocus>Cancel</button>
                    <button type="button" className="ed-btn is-danger" onClick={confirmDelete}>Delete and remove from {pending.variantIds.length}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </DeleteContext.Provider>
      </UsageContext.Provider>
    </IssuesContext.Provider>
  );
}

function TopBar({ status, savedAt, canUndo, canRedo, onUndo, onRedo, errorCount }: { status: SaveStatus; savedAt: Date | null; canUndo: boolean; canRedo: boolean; onUndo: () => void; onRedo: () => void; errorCount: number }) {
  return (
    <header className="ed-top">
      <span className="ed-brand">CVCraft</span>
      <span className="ed-top-title">Editor</span>
      <span className={`ed-status is-${status}`} role="status" aria-live="polite">
        {STATUS_TEXT[status]}
        {status === "invalid" && errorCount ? ` (${errorCount})` : ""}
        {status === "saved" && savedAt ? ` · ${savedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""}
      </span>
      <span className="ed-top-actions">
        <button type="button" className="ed-btn is-quiet" onClick={onUndo} disabled={!canUndo} title="Undo (⌘Z)">Undo</button>
        <button type="button" className="ed-btn is-quiet" onClick={onRedo} disabled={!canRedo} title="Redo (⇧⌘Z)">Redo</button>
      </span>
    </header>
  );
}

function Nav({ lib, sel, setSel, edit, issues, requestDelete, variants, vid, setVid, variantIssueCount }: { lib: Library; sel: Selection; setSel: (s: Selection) => void; edit: Edit; issues: Issue[]; requestDelete: (r: DeleteRequest) => void; variants: Record<string, Variant>; vid: string | null; setVid: (id: string) => void; variantIssueCount: number }) {
  const count = (prefix: string) => issues.filter((i) => i.path === prefix || i.path.startsWith(prefix + "/")).length;
  const item = (s: Selection, label: string, prefix: string, meta?: string) => {
    const active = sel.kind === s.kind && (s.kind !== "work" || (sel as any).index === s.index);
    const n = count(prefix);
    return (
      <button type="button" className={`ed-nav-item${active ? " is-active" : ""}`} aria-current={active ? "page" : undefined} onClick={() => setSel(s)}
        aria-label={`${label}${meta ? `, ${meta}` : ""}${n ? `, ${n} problem${n === 1 ? "" : "s"}` : ""}`}>
        <span className="ed-nav-label">{label}</span>
        {n > 0 && <span className="ed-badge" aria-label={`${n} problems`}>{n}</span>}
        {meta && <span className="ed-nav-meta">{meta}</span>}
      </button>
    );
  };
  return (
    <nav className="ed-nav" aria-label="Editor">
      <p className="ed-nav-group">Version</p>
      <select className="ed-nav-select" aria-label="Version" value={vid ?? ""} onChange={(e) => setVid(e.target.value)}>
        {Object.entries(variants).map(([id, v]) => <option key={id} value={id}>{v.title}</option>)}
      </select>
      <button type="button" className={`ed-nav-item${sel.kind === "sections" ? " is-active" : ""}`} aria-current={sel.kind === "sections" ? "page" : undefined} onClick={() => setSel({ kind: "sections" })}>
        <span className="ed-nav-label">Sections & labels</span>
        {variantIssueCount > 0 && <span className="ed-badge" aria-label={`${variantIssueCount} problems`}>{variantIssueCount}</span>}
      </button>
      <button type="button" className={`ed-nav-item${sel.kind === "style" ? " is-active" : ""}`} aria-current={sel.kind === "style" ? "page" : undefined} onClick={() => setSel({ kind: "style" })}>
        <span className="ed-nav-label">Style</span>
      </button>
      <p className="ed-nav-group">Library</p>
      {item({ kind: "profile" }, "Profile", "/basics")}
      {item({ kind: "summaries" }, "Summaries", "/summaries", String(lib.summaries?.length ?? 0))}
      <p className="ed-nav-group">Experience</p>
      <ul className="ed-nav-list">
        {lib.work.map((w, i) => (
          <li key={w.id} className="ed-nav-row">
            {item({ kind: "work", index: i }, w.name || "Untitled", `/work/${i}`)}
            <ItemTools index={i} count={lib.work.length} deleteLabel={`Delete ${w.name}`}
              onMove={(to) => { edit((l) => void (l.work = move(l.work, i, to)), { step: true }); if (sel.kind === "work" && sel.index === i) setSel({ kind: "work", index: to }); }}
              onDelete={() => requestDelete({ label: w.name || "this employer", ids: idsWithin(w), remove: (l) => void (l.work = l.work.filter((x) => x.id !== w.id)), after: () => setSel({ kind: "profile" }) })} />
          </li>
        ))}
      </ul>
      <AddRow placeholder="New employer" buttonLabel="Add" onAdd={(t) => {
        edit((l) => {
          const id = newId(l, "work", t);
          const year = String(new Date().getFullYear());
          l.work.unshift({ id, name: t, startDate: year, positions: [{ id: newId(l, `pos.${id.slice(5)}`, "role"), position: "", startDate: year, highlights: [] }] });
        }, { step: true });
        setSel({ kind: "work", index: 0 });
      }} />
      <p className="ed-nav-group">More</p>
      {item({ kind: "education" }, "Education", "/education", String(lib.education?.length ?? 0))}
      {item({ kind: "skills" }, "Skills", "/skills", String(lib.skills?.length ?? 0))}
      {item({ kind: "tools" }, "Tools", "/tools", String(lib.tools?.length ?? 0))}
      {item({ kind: "development" }, "Courses", "/development", String(lib.development?.length ?? 0))}
    </nav>
  );
}

type LeveledIssue = Issue & { level: "error" | "warning" | "info" };

function Problems({ issues, onGo }: { issues: LeveledIssue[]; onGo: (file: string, path: string) => void }) {
  if (!issues.length) return null;
  const order = { error: 0, warning: 1, info: 2 };
  return (
    <section className="ed-card ed-problems" aria-label="Problems">
      <header className="ed-card-head"><h3>Checks</h3></header>
      <ul>
        {[...issues].sort((a, b) => order[a.level] - order[b.level]).map((i, n) => (
          <li key={n} className={`is-${i.level}`}>
            <span className="ed-problem-level">{i.level === "error" ? "Fix" : i.level === "warning" ? "Check" : "Note"}</span>
            <span className="ed-problem-text">{i.file && i.file !== "library.json" ? `${i.file}: ` : ""}{friendly(i.message, i.path)}</span>
            {(i.file === "library.json" || i.file.startsWith("variants/")) && i.path && <button type="button" className="ed-btn is-quiet" onClick={() => onGo(i.file, i.path)}>Go to</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

const VIEWS = [
  { key: "designed", label: "Designed", profile: "designed", width: 960 },
  { key: "print-simple", label: "Print simplified", profile: "print-simple", width: 960 },
  { key: "ats", label: "ATS", profile: "ats", width: 960 },
  { key: "phone", label: "Phone", profile: "designed", width: 390 },
] as const;

/**
 * The real resume page in a frame (dev route /preview/public/<profile>/<variant>/),
 * rendered at sheet or phone width and scaled to fit. Selecting a section in the
 * editor highlights it here.
 */
function Preview({ base, variantIds, titles, vid, setVid, highlight }: { base: string; variantIds: string[]; titles: Record<string, string>; vid: string; setVid: (id: string) => void; highlight: Highlight | null }) {
  const [view, setView] = useState<(typeof VIEWS)[number]["key"]>("designed");
  const v = VIEWS.find((x) => x.key === view)!;
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(480);
  const scrollY = useRef(0);
  const scale = Math.min(1, boxWidth / v.width);
  const src = `${base}/preview/public/${v.profile}/${vid}/`;

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([e]) => setBoxWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  // Reload only the preview after a save, keeping its scroll position.
  useEffect(() => {
    const reload = () => {
      const w = frame.current?.contentWindow;
      if (!w) return;
      scrollY.current = w.scrollY;
      w.location.reload();
    };
    import.meta.hot?.on("cvcraft:data-saved", reload);
    return () => import.meta.hot?.off?.("cvcraft:data-saved", reload);
  }, []);

  const sendHighlight = useCallback((scroll = highlight?.scroll ?? false) => {
    if (highlight) frame.current?.contentWindow?.postMessage({ type: "cvcraft:highlight", section: highlight.type || null, index: highlight.index, scroll }, location.origin);
  }, [highlight]);
  useEffect(() => sendHighlight(), [sendHighlight]);


  return (
    <aside className="ed-preview" aria-label="Preview">
      <div className="ed-preview-bar">
        <label>
          Preview
          <select value={vid} onChange={(e) => setVid(e.target.value)}>
            {variantIds.map((id) => <option key={id} value={id}>{titles[id]}</option>)}
          </select>
        </label>
        <a className="ed-btn is-quiet" href={src} target="_blank" rel="noreferrer">Open</a>
      </div>
      <div className="ed-views" role="radiogroup" aria-label="Preview view">
        {VIEWS.map((x) => (
          <button key={x.key} type="button" role="radio" aria-checked={view === x.key} className={`ed-view${view === x.key ? " is-on" : ""}`} onClick={() => setView(x.key)}>{x.label}</button>
        ))}
      </div>
      <div className={`ed-preview-box${view === "phone" ? " is-phone" : ""}`} ref={box}>
        <iframe
          ref={frame}
          title={`Preview: ${titles[vid]}, ${v.label}`}
          src={src}
          style={{ width: v.width, height: `${100 / scale}%`, transform: `scale(${scale})`, left: view === "phone" ? Math.max(0, (boxWidth - v.width * scale) / 2) : 0 }}
          onLoad={() => { frame.current?.contentWindow?.scrollTo(0, scrollY.current); if (highlight?.type) sendHighlight(false); }}
        />
      </div>
    </aside>
  );
}
