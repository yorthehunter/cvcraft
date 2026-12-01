// Library forms: one per part of the library. Each edits a draft copy through
// `edit`, which autosaves after a pause if the result is valid.
import { useContext } from "react";
import type { Library } from "../lib/resume";
import { AddRow, Card, DateField, DeleteContext, ItemTools, StringList, TextField, UsedBy, move } from "./fields";
import { idsWithin, newId, shortOf } from "./model";

export type Edit = (fn: (lib: Library) => void, opts?: { step?: boolean }) => void;
type FormProps = { lib: Library; edit: Edit };

const L = (lib: Library) => lib as any; // optional lists are created on first add

// ---------- profile ----------

export function ProfileForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const b = lib.basics;
  return (
    <>
      <Card title="Profile">
        <TextField label="Name" value={b.name} path="/basics/name" onChange={(v) => edit((l) => void (l.basics.name = v ?? ""))} />
        <TextField label="Default headline" value={b.label} path="/basics/label" hint="Used by every variant that doesn't set its own. Separate phrases with •" onChange={(v) => edit((l) => void (l.basics.label = v ?? ""))} />
        <TextField label="Email" inputMode="email" value={b.email} path="/basics/email" onChange={(v) => edit((l) => void (l.basics.email = v ?? ""))} />
        <div className="ed-row">
          <TextField label="City" value={b.location?.city} path="/basics/location/city" onChange={(v) => edit((l) => void (l.basics.location = { region: l.basics.location?.region ?? "", city: v ?? "" }))} />
          <TextField label="Region" value={b.location?.region} path="/basics/location/region" onChange={(v) => edit((l) => void (l.basics.location = { city: l.basics.location?.city ?? "", region: v ?? "" }))} />
        </div>
        <p className="ed-hint">Your phone number lives in contact.private.json and only appears in sent files. It isn't editable here.</p>
      </Card>
      <Card title="Links">
        {(b.profiles ?? []).map((p, i, all) => (
          <div className="ed-item" key={p.id}>
            <div className="ed-item-head">
              <strong>{p.network || "Link"}</strong>
              <ItemTools index={i} count={all.length} deleteLabel={`Delete ${p.network} link`}
                onMove={(to) => edit((l) => void (l.basics.profiles = move(l.basics.profiles!, i, to)), { step: true })}
                onDelete={() => requestDelete({ label: `${p.network} link`, ids: [p.id], remove: (l) => void (l.basics.profiles = l.basics.profiles!.filter((x) => x.id !== p.id)) })} />
            </div>
            <div className="ed-row">
              <TextField label="Network" value={p.network} path={`/basics/profiles/${i}/network`} onChange={(v) => edit((l) => void (l.basics.profiles![i].network = v ?? ""))} />
              <TextField label="Link text" optional value={p.label} path={`/basics/profiles/${i}/label`} placeholder="Shows the address if empty" onChange={(v) => edit((l) => { if (v === undefined) delete l.basics.profiles![i].label; else l.basics.profiles![i].label = v; })} />
            </div>
            <TextField label="URL" inputMode="url" value={p.url} path={`/basics/profiles/${i}/url`} onChange={(v) => edit((l) => void (l.basics.profiles![i].url = v ?? ""))} />
          </div>
        ))}
        <AddRow placeholder="Network, e.g. GitHub" buttonLabel="Add link" onAdd={(t) => edit((l) => void (l.basics.profiles = [...(l.basics.profiles ?? []), { id: newId(l, "profile", t), network: t, url: "https://" }]), { step: true })} />
      </Card>
    </>
  );
}

// ---------- summaries ----------

export function SummariesForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const list = lib.summaries ?? [];
  return (
    <>
      {list.map((s, si) => (
        <Card key={s.id} title={<>Summary <code>{s.id}</code></>} actions={
          <span className="ed-card-actions">
            <UsedBy id={s.id} />
            <ItemTools index={si} count={list.length} deleteLabel="Delete summary"
              onMove={(to) => edit((l) => void (l.summaries = move(l.summaries!, si, to)), { step: true })}
              onDelete={() => requestDelete({ label: "this summary", ids: [s.id], remove: (l) => void (l.summaries = l.summaries!.filter((x) => x.id !== s.id)) })} />
          </span>
        }>
          {s.paragraphs.map((p, pi) => (
            <div className="ed-bullet" key={pi}>
              <TextField label={`Paragraph ${pi + 1}`} multiline value={p} path={`/summaries/${si}/paragraphs/${pi}`} onChange={(v) => edit((l) => void (l.summaries![si].paragraphs[pi] = v ?? ""))} />
              <ItemTools index={pi} count={s.paragraphs.length} deleteLabel="Delete paragraph"
                onMove={(to) => edit((l) => void (l.summaries![si].paragraphs = move(l.summaries![si].paragraphs, pi, to)), { step: true })}
                onDelete={() => edit((l) => void (l.summaries![si].paragraphs = l.summaries![si].paragraphs.filter((_, j) => j !== pi)))} />
            </div>
          ))}
          <AddRow multiline placeholder="New paragraph" buttonLabel="Add paragraph" onAdd={(t) => edit((l) => void l.summaries![si].paragraphs.push(t), { step: true })} />
        </Card>
      ))}
      <Card title="New summary">
        <AddRow multiline placeholder="First paragraph" buttonLabel="Add summary" onAdd={(t) => edit((l) => void (L(l).summaries = [...(l.summaries ?? []), { id: newId(l, "summary", t), paragraphs: [t] }]), { step: true })} />
      </Card>
    </>
  );
}

// ---------- employer ----------

export function WorkForm({ lib, edit, index }: FormProps & { index: number }) {
  const requestDelete = useContext(DeleteContext);
  const w = lib.work[index];
  if (!w) return <p className="ed-empty">That employer no longer exists.</p>;
  const wp = `/work/${index}`;
  const short = shortOf(w.id);
  const ed = (fn: (work: Library["work"][number]) => void, opts?: { step?: boolean }) => edit((l) => fn(l.work[index]), opts);
  return (
    <>
      <Card title={<>{w.name || "Employer"} <UsedBy id={w.id} /></>}>
        <TextField label="Company" value={w.name} path={`${wp}/name`} onChange={(v) => ed((x) => void (x.name = v ?? ""))} />
        <TextField label="About the company" optional multiline value={w.description} path={`${wp}/description`} hint="Shown on the web page and its downloads; left out of sent files (D-051)." onChange={(v) => ed((x) => { if (v === undefined) delete x.description; else x.description = v; })} />
        <div className="ed-row">
          <DateField label="From" value={w.startDate} path={`${wp}/startDate`} onChange={(v) => ed((x) => void (x.startDate = v ?? ""))} />
          <DateField label="To" optional value={w.endDate} path={`${wp}/endDate`} hint="Empty means present" onChange={(v) => ed((x) => { if (v === undefined) delete x.endDate; else x.endDate = v; })} />
        </div>
      </Card>

      {w.positions.map((p, pi) => {
        const pp = `${wp}/positions/${pi}`;
        const edp = (fn: (pos: typeof p) => void, opts?: { step?: boolean }) => ed((x) => fn(x.positions[pi]), opts);
        return (
          <Card key={p.id} title={<>{p.position || "Role"} <UsedBy id={p.id} /></>} actions={
            <ItemTools index={pi} count={w.positions.length} deleteLabel="Delete role"
              onMove={(to) => ed((x) => void (x.positions = move(x.positions, pi, to)), { step: true })}
              onDelete={() => w.positions.length > 1
                ? requestDelete({ label: `the role "${p.position}"`, ids: idsWithin(p), remove: (l) => void (l.work[index].positions = l.work[index].positions.filter((y) => y.id !== p.id)) })
                : requestDelete({ label: `${w.name} (its only role)`, ids: idsWithin(w), remove: (l) => void (l.work = l.work.filter((y) => y.id !== w.id)) })} />
          }>
            <TextField label="Title" value={p.position} path={`${pp}/position`} onChange={(v) => edp((x) => void (x.position = v ?? ""))} />
            <div className="ed-row">
              <DateField label="From" value={p.startDate} path={`${pp}/startDate`} onChange={(v) => edp((x) => void (x.startDate = v ?? ""))} />
              <DateField label="To" optional value={p.endDate} path={`${pp}/endDate`} hint="Empty means present" onChange={(v) => edp((x) => { if (v === undefined) delete x.endDate; else x.endDate = v; })} />
            </div>
            <TextField label="Summary" optional multiline value={p.summary} path={`${pp}/summary`} hint="A sentence under the title, before the bullets." onChange={(v) => edp((x) => { if (v === undefined) delete x.summary; else x.summary = v; })} />
            <span className="ed-label">Bullets</span>
            <ol className="ed-bullets">
              {(p.highlights ?? []).map((h, hi, all) => (
                <li className="ed-bullet" key={h.id}>
                  <div className="ed-bullet-main">
                    <TextField label={`Bullet ${hi + 1}`} multiline value={h.text} path={`${pp}/highlights/${hi}/text`} onChange={(v) => edp((x) => void (x.highlights![hi].text = v ?? ""))} />
                    <UsedBy id={h.id} />
                  </div>
                  <ItemTools index={hi} count={all.length} deleteLabel="Delete bullet"
                    onMove={(to) => edp((x) => void (x.highlights = move(x.highlights!, hi, to)), { step: true })}
                    onDelete={() => requestDelete({ label: "this bullet", ids: [h.id], remove: (l) => { const x = l.work[index].positions[pi]; x.highlights = x.highlights!.filter((y) => y.id !== h.id); } })} />
                </li>
              ))}
            </ol>
            <AddRow multiline placeholder="New bullet (⌘↵ to add)" buttonLabel="Add bullet"
              onAdd={(t) => edit((l) => {
                const pos = l.work[index].positions[pi];
                pos.highlights = [...(pos.highlights ?? []), { id: newId(l, `hl.${short}`, t), text: t }];
              }, { step: true })} />
          </Card>
        );
      })}

      <Card title="New role at this company">
        <AddRow placeholder="Title" buttonLabel="Add role" onAdd={(t) => edit((l) => void l.work[index].positions.push({ id: newId(l, `pos.${short}`, t), position: t, startDate: l.work[index].startDate, highlights: [] }), { step: true })} />
      </Card>
    </>
  );
}

// ---------- education, skills, tools, courses ----------

export function EducationForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const list = lib.education ?? [];
  return (
    <>
      {list.map((e, i) => (
        <Card key={e.id} title={<>{e.studyType || "Degree"}{e.area ? `, ${e.area}` : ""} <UsedBy id={e.id} /></>} actions={
          <ItemTools index={i} count={list.length} deleteLabel="Delete degree"
            onMove={(to) => edit((l) => void (l.education = move(l.education!, i, to)), { step: true })}
            onDelete={() => requestDelete({ label: "this degree", ids: [e.id], remove: (l) => void (l.education = l.education!.filter((x) => x.id !== e.id)) })} />
        }>
          <div className="ed-row">
            <TextField label="Degree" value={e.studyType} path={`/education/${i}/studyType`} placeholder="Master of Science" onChange={(v) => edit((l) => void (l.education![i].studyType = v ?? ""))} />
            <TextField label="Field" value={e.area} path={`/education/${i}/area`} onChange={(v) => edit((l) => void (l.education![i].area = v ?? ""))} />
          </div>
          <TextField label="School" value={e.institution} path={`/education/${i}/institution`} onChange={(v) => edit((l) => void (l.education![i].institution = v ?? ""))} />
          <div className="ed-row">
            <DateField label="From" optional value={e.startDate} path={`/education/${i}/startDate`} onChange={(v) => edit((l) => { const x = l.education![i]; if (v === undefined) delete x.startDate; else x.startDate = v; })} />
            <DateField label="To" optional value={e.endDate} path={`/education/${i}/endDate`} onChange={(v) => edit((l) => { const x = l.education![i]; if (v === undefined) delete x.endDate; else x.endDate = v; })} />
          </div>
        </Card>
      ))}
      <Card title="New degree">
        <AddRow placeholder="School" buttonLabel="Add degree" onAdd={(t) => edit((l) => void (L(l).education = [...(l.education ?? []), { id: newId(l, "edu", t), studyType: "", area: "", institution: t }]), { step: true })} />
      </Card>
    </>
  );
}

export function SkillsForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const list = lib.skills ?? [];
  return (
    <>
      {list.map((s, i) => (
        <Card key={s.id} title={<>{s.name || "Skill group"} <UsedBy id={s.id} /></>} actions={
          <ItemTools index={i} count={list.length} deleteLabel="Delete skill group"
            onMove={(to) => edit((l) => void (l.skills = move(l.skills!, i, to)), { step: true })}
            onDelete={() => requestDelete({ label: `"${s.name}"`, ids: [s.id], remove: (l) => void (l.skills = l.skills!.filter((x) => x.id !== s.id)) })} />
        }>
          <TextField label="Name" value={s.name} path={`/skills/${i}/name`} onChange={(v) => edit((l) => void (l.skills![i].name = v ?? ""))} />
          <StringList label="Keywords" values={s.keywords} path={`/skills/${i}/keywords`} onChange={(v) => edit((l) => void (l.skills![i].keywords = v))} />
        </Card>
      ))}
      <Card title="New skill group">
        <AddRow placeholder="Name, e.g. Design Systems" buttonLabel="Add group" onAdd={(t) => edit((l) => void (L(l).skills = [...(l.skills ?? []), { id: newId(l, "skill", t), name: t, keywords: [] }]), { step: true })} />
      </Card>
    </>
  );
}

export function ToolsForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const list = lib.tools ?? [];
  return (
    <>
      {list.map((g, i) => (
        <Card key={g.id} title={<>{g.name || `Group ${i + 1}`} <UsedBy id={g.id} /></>} actions={
          <ItemTools index={i} count={list.length} deleteLabel="Delete tool group"
            onMove={(to) => edit((l) => void (l.tools = move(l.tools!, i, to)), { step: true })}
            onDelete={() => requestDelete({ label: "this tool group", ids: [g.id], remove: (l) => void (l.tools = l.tools!.filter((x) => x.id !== g.id)) })} />
        }>
          <TextField label="Group name" optional value={g.name} path={`/tools/${i}/name`} hint="For you; the template doesn't show it." onChange={(v) => edit((l) => { const x = l.tools![i]; if (v === undefined) delete x.name; else x.name = v; })} />
          <StringList label="Tools" values={g.keywords} path={`/tools/${i}/keywords`} onChange={(v) => edit((l) => void (l.tools![i].keywords = v))} />
        </Card>
      ))}
      <Card title="New tool group">
        <AddRow placeholder="First tool, e.g. Figma" buttonLabel="Add group" onAdd={(t) => edit((l) => void (L(l).tools = [...(l.tools ?? []), { id: newId(l, "tools", t), keywords: [t] }]), { step: true })} />
      </Card>
    </>
  );
}

export function CoursesForm({ lib, edit }: FormProps) {
  const requestDelete = useContext(DeleteContext);
  const list = lib.development ?? [];
  const set = (i: number, key: "instructor" | "date" | "url", v: string | undefined) =>
    edit((l) => { const x = l.development![i] as any; if (v === undefined) delete x[key]; else x[key] = v; });
  return (
    <>
      {list.map((c, i) => (
        <Card key={c.id} title={<>{c.name || "Course"} <UsedBy id={c.id} /></>} actions={
          <ItemTools index={i} count={list.length} deleteLabel="Delete course"
            onMove={(to) => edit((l) => void (l.development = move(l.development!, i, to)), { step: true })}
            onDelete={() => requestDelete({ label: `"${c.name}"`, ids: [c.id], remove: (l) => void (l.development = l.development!.filter((x) => x.id !== c.id)) })} />
        }>
          <TextField label="Course" value={c.name} path={`/development/${i}/name`} onChange={(v) => edit((l) => void (l.development![i].name = v ?? ""))} />
          <div className="ed-row">
            <TextField label="Offered by" value={c.issuer} path={`/development/${i}/issuer`} placeholder="Maven" onChange={(v) => edit((l) => void (l.development![i].issuer = v ?? ""))} />
            <TextField label="Instructor" optional value={c.instructor} path={`/development/${i}/instructor`} onChange={(v) => set(i, "instructor", v)} />
          </div>
          <div className="ed-row">
            <DateField label="Date" optional value={c.date} path={`/development/${i}/date`} onChange={(v) => set(i, "date", v)} />
            <TextField label="URL" optional inputMode="url" value={c.url} path={`/development/${i}/url`} onChange={(v) => set(i, "url", v)} />
          </div>
        </Card>
      ))}
      <Card title="New course">
        <AddRow placeholder="Course name" buttonLabel="Add course" onAdd={(t) => edit((l) => void (L(l).development = [...(l.development ?? []), { id: newId(l, "dev", t), name: t, issuer: "" }]), { step: true })} />
      </Card>
    </>
  );
}
