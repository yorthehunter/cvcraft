// Editor state: the working copy, autosave (validate-then-write, D-058), and
// undo/redo for the session.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Library } from "../lib/resume";
import { fetchData, saveData, type Issues, type Variants } from "./api";

export type SaveStatus = "loading" | "saved" | "pending" | "saving" | "invalid" | "error";
type Snapshot = { library: Library; variants: Variants };

const AUTOSAVE_MS = 700;
const clone = <T,>(x: T): T => structuredClone(x);

export function useEditorData() {
  const [doc, setDoc] = useState<Snapshot | null>(null);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [issues, setIssues] = useState<Issues>({ errors: [], warnings: [], info: [] });
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const saved = useRef<Snapshot | null>(null); // what's on disk
  const past = useRef<Snapshot[]>([]);
  const future = useRef<Snapshot[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const latest = useRef<Snapshot | null>(null);
  const saving = useRef(false);
  const again = useRef(false);
  const lastWasStep = useRef(false);
  const [, force] = useState(0);

  useEffect(() => {
    fetchData()
      .then((d) => {
        const snap = { library: d.library, variants: d.variants };
        saved.current = clone(snap);
        latest.current = snap;
        setDoc(snap);
        setStatus("saved");
      })
      .catch((e) => {
        setLoadError(e.message);
        setStatus("error");
      });
  }, []);

  const flush = useCallback(async () => {
    const current = latest.current;
    if (!current || !saved.current) return;
    if (saving.current) {
      again.current = true;
      return;
    }
    const changes: { library?: Library; variants?: Variants } = {};
    if (JSON.stringify(current.library) !== JSON.stringify(saved.current.library)) changes.library = current.library;
    const changedVariants = Object.fromEntries(
      Object.entries(current.variants).filter(([id, v]) => JSON.stringify(v) !== JSON.stringify(saved.current!.variants[id])),
    );
    if (Object.keys(changedVariants).length) changes.variants = changedVariants;
    if (!changes.library && !changes.variants) {
      setStatus("saved");
      return;
    }
    saving.current = true;
    setStatus("saving");
    try {
      const r = await saveData(changes);
      setIssues({ errors: r.errors ?? [], warnings: r.warnings ?? [], info: r.info ?? [] });
      if (r.ok) {
        saved.current = clone(current);
        setSavedAt(new Date());
        setStatus("saved");
      } else if (r.status === 422) {
        setStatus("invalid");
      } else {
        setIssues({ errors: [{ file: "", path: "", message: r.error ?? `Save failed (${r.status})` }], warnings: [], info: [] });
        setStatus("error");
      }
    } catch (e: any) {
      setIssues({ errors: [{ file: "", path: "", message: e.message }], warnings: [], info: [] });
      setStatus("error");
    } finally {
      saving.current = false;
      if (again.current) {
        again.current = false;
        flush();
      }
    }
  }, []);

  /**
   * Apply a change to a copy of the working data; it autosaves after a pause.
   * Typing in a field groups into one undo step per pause; `step: true`
   * (adds, deletes, moves) always makes its own step.
   */
  const update = useCallback(
    (fn: (draft: Snapshot) => void, opts: { step?: boolean } = {}) => {
      const base = latest.current;
      if (!base) return;
      const next = clone(base);
      fn(next);
      if (opts.step || lastWasStep.current || status !== "pending" || past.current.length === 0) past.current.push(clone(base));
      lastWasStep.current = !!opts.step;
      future.current = [];
      latest.current = next;
      setDoc(next);
      setStatus("pending");
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, AUTOSAVE_MS);
    },
    [flush, status],
  );

  const restore = useCallback(
    (from: React.MutableRefObject<Snapshot[]>, to: React.MutableRefObject<Snapshot[]>) => {
      const snap = from.current.pop();
      if (!snap || !latest.current) return;
      to.current.push(clone(latest.current));
      latest.current = snap;
      setDoc(snap);
      clearTimeout(timer.current);
      flush();
      force((n) => n + 1);
    },
    [flush],
  );

  return {
    doc,
    status,
    issues,
    loadError,
    savedAt,
    update,
    undo: () => restore(past, future),
    redo: () => restore(future, past),
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
  };
}
