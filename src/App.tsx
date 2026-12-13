import { useEffect, useMemo, useState } from "react";

type Channel = "Instagram" | "TikTok" | "LinkedIn" | "YouTube";
type WorkflowType = "repurpose" | "footage";
type ProjectStatus = "Draft" | "In review" | "Approved";

type Brand = {
  id: string;
  name: string;
  category: string;
  audience: string;
  voice: string;
  keyMessage: string;
  guardrails: string;
  channels: Channel[];
  color: string;
};

type Project = {
  id: string;
  title: string;
  brandId: string;
  type: WorkflowType;
  status: ProjectStatus;
  createdAt: string;
  sourceText?: string;
  fileName?: string;
  fileSize?: number;
  drafts: { channel: Channel; text: string }[];
};

const initialBrands: Brand[] = [
  {
    id: "brand-northstar",
    name: "Northstar Coffee",
    category: "Food & beverage",
    audience: "Curious coffee drinkers who care about where their coffee comes from.",
    voice: "Warm, curious, knowledgeable",
    keyMessage: "Great coffee can do good from the very first sip.",
    guardrails: "Never make unverified health or sustainability claims.",
    channels: ["Instagram", "TikTok", "YouTube"],
    color: "#b56f48",
  },
  {
    id: "brand-form",
    name: "Form & Function",
    category: "Design studio",
    audience: "Founders and small teams making thoughtful digital products.",
    voice: "Clear, confident, practical",
    keyMessage: "Good design makes complex things feel simple.",
    guardrails: "Avoid jargon, hype, and promising specific business outcomes.",
    channels: ["LinkedIn", "Instagram"],
    color: "#657c70",
  },
];

const initialProjects: Project[] = [
  {
    id: "project-origin",
    title: "Where our beans begin",
    brandId: "brand-northstar",
    type: "repurpose",
    status: "In review",
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    sourceText:
      "We visited the farm where our new single-origin coffee is grown. The growers use shade trees to protect the soil, and harvest the cherries by hand when they are perfectly ripe. We want people to know the story behind their morning cup.",
    drafts: [
      {
        channel: "Instagram",
        text: "A better cup starts long before it reaches your kitchen. We visited the farm behind our new single-origin roast, where every cherry is picked by hand. Meet the people and place behind your morning ritual. ☕",
      },
      {
        channel: "TikTok",
        text: "Come with us to the farm where our new single-origin coffee begins. Shade trees, hand-picked cherries, and a whole lot of care in every cup. This is the story behind your morning coffee.",
      },
    ],
  },
  {
    id: "project-cut",
    title: "Studio process: first cut",
    brandId: "brand-form",
    type: "footage",
    status: "Draft",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    fileName: "studio-process.mov",
    fileSize: 248 * 1024 * 1024,
    drafts: [],
  },
];

const channels: Channel[] = ["Instagram", "TikTok", "LinkedIn", "YouTube"];
const brandStorageKey = "studio.brands.v1";
const projectStorageKey = "studio.projects.v1";

function readStorage<T>(key: string, fallback: T): T {
  try {
    const stored = localStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : fallback;
  } catch {
    return fallback;
  }
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatRelativeDate(value: string) {
  const minutes = Math.max(1, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatBytes(bytes?: number) {
  if (!bytes) return "";
  return bytes >= 1024 ** 3
    ? `${(bytes / 1024 ** 3).toFixed(1)} GB`
    : `${Math.round(bytes / 1024 ** 2)} MB`;
}

function App() {
  const [brands, setBrands] = useState<Brand[]>(() => readStorage(brandStorageKey, initialBrands));
  const [projects, setProjects] = useState<Project[]>(() =>
    readStorage(projectStorageKey, initialProjects),
  );
  const [activeBrandId, setActiveBrandId] = useState("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [modal, setModal] = useState<"brand" | "project" | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => localStorage.setItem(brandStorageKey, JSON.stringify(brands)), [brands]);
  useEffect(() => localStorage.setItem(projectStorageKey, JSON.stringify(projects)), [projects]);

  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? null;
  const visibleProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter((project) => {
      const brand = brands.find((item) => item.id === project.brandId);
      const matchesBrand = activeBrandId === "all" || project.brandId === activeBrandId;
      const matchesSearch =
        !query ||
        project.title.toLowerCase().includes(query) ||
        brand?.name.toLowerCase().includes(query);
      return matchesBrand && matchesSearch;
    });
  }, [activeBrandId, brands, projects, search]);

  function addBrand(brand: Omit<Brand, "id" | "color">) {
    const palette = ["#7b78a8", "#bd795d", "#63889a", "#b58b4f"];
    const created = {
      ...brand,
      id: makeId("brand"),
      color: palette[brands.length % palette.length],
    };
    setBrands((current) => [...current, created]);
    setActiveBrandId(created.id);
    setModal(null);
  }

  function addProject(project: Omit<Project, "id" | "createdAt" | "drafts">) {
    const created: Project = {
      ...project,
      id: makeId("project"),
      createdAt: new Date().toISOString(),
      drafts: [],
    };
    setProjects((current) => [created, ...current]);
    setModal(null);
    setSelectedProjectId(created.id);
  }

  function updateProject(updated: Project) {
    setProjects((current) =>
      current.map((project) => (project.id === updated.id ? updated : project)),
    );
  }

  const draftCount = projects.reduce((total, project) => total + project.drafts.length, 0);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="wordmark" href="#" aria-label="Studio home">
          <span className="wordmark-icon">s</span>
          <span>studio<span className="wordmark-period">.</span></span>
        </a>
        <div className="workspace-label">WORKSPACE</div>
        <button
          className={`nav-item ${activeBrandId === "all" ? "selected" : ""}`}
          onClick={() => setActiveBrandId("all")}
        >
          <span className="nav-icon">⌂</span> All projects
          <span className="nav-count">{projects.length}</span>
        </button>
        <div className="brand-heading">
          <span>YOUR BRANDS</span>
          <button className="icon-button add-brand-button" onClick={() => setModal("brand")} aria-label="Add brand">
            +
          </button>
        </div>
        <div className="brand-list">
          {brands.map((brand) => (
            <button
              className={`brand-nav ${activeBrandId === brand.id ? "selected" : ""}`}
              key={brand.id}
              onClick={() => setActiveBrandId(brand.id)}
            >
              <span className="brand-monogram" style={{ backgroundColor: brand.color }}>
                {brand.name.slice(0, 1)}
              </span>
              <span className="brand-nav-name">{brand.name}</span>
              <span className="brand-project-count">
                {projects.filter((project) => project.brandId === brand.id).length}
              </span>
            </button>
          ))}
          <button className="add-brand-link" onClick={() => setModal("brand")}>
            <span>＋</span> Add a brand
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="user-avatar">M</div>
          <div className="user-details">
            <strong>Morgan Lee</strong>
            <span>Personal workspace</span>
          </div>
          <button className="icon-button" aria-label="Workspace settings">···</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <span>Workspace</span><span className="crumb-slash">/</span>
            <strong>{activeBrandId === "all" ? "All projects" : brands.find((brand) => brand.id === activeBrandId)?.name}</strong>
          </div>
          <div className="topbar-right">
            <span className="demo-pill"><span /> Demo workspace</span>
            <button className="help-button" aria-label="Help">?</button>
          </div>
        </header>

        <section className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">YOUR CONTENT, IN GOOD HANDS</div>
              <h1>{activeBrandId === "all" ? "Content workspace" : brands.find((brand) => brand.id === activeBrandId)?.name}</h1>
              <p>Every brief, brand, and idea — in one thoughtful place.</p>
            </div>
            <button className="primary-button" onClick={() => setModal("project")}>
              <span className="button-plus">＋</span> New project
            </button>
          </div>

          <div className="metric-row">
            <div className="metric-card">
              <span className="metric-icon projects-icon">▤</span>
              <div><strong>{visibleProjects.length}</strong><span>Active projects</span></div>
            </div>
            <div className="metric-card">
              <span className="metric-icon drafts-icon">✳</span>
              <div><strong>{draftCount}</strong><span>Drafts to review</span></div>
            </div>
            <div className="metric-card">
              <span className="metric-icon brands-icon">◈</span>
              <div><strong>{brands.length}</strong><span>Brand briefs</span></div>
            </div>
          </div>

          <div className="projects-toolbar">
            <div>
              <h2>Recent projects</h2>
              <span className="section-subtitle">A little momentum goes a long way.</span>
            </div>
            <label className="search-box">
              <span>⌕</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" />
              <kbd>⌘ K</kbd>
            </label>
          </div>

          {visibleProjects.length ? (
            <div className="project-grid">
              {visibleProjects.map((project) => {
                const brand = brands.find((item) => item.id === project.brandId);
                return (
                  <button className="project-card" key={project.id} onClick={() => setSelectedProjectId(project.id)}>
                    <div className={`project-cover ${project.type === "footage" ? "footage-cover" : "repurpose-cover"}`}>
                      <div className="cover-topline">
                        <span className={`type-chip ${project.type}`}>
                          <span>{project.type === "repurpose" ? "↗" : "▶"}</span>
                          {project.type === "repurpose" ? "REPURPOSE" : "RAW FOOTAGE"}
                        </span>
                        <span className="cover-more">···</span>
                      </div>
                      <div className="cover-art">
                        {project.type === "repurpose" ? (
                          <><span className="art-ring ring-one" /><span className="art-ring ring-two" /><span className="art-spark">✳</span></>
                        ) : (
                          <><span className="video-frame"><span className="play-triangle">▶</span></span><span className="film-dot dot-one" /><span className="film-dot dot-two" /></>
                        )}
                      </div>
                      <div className="cover-bottomline">
                        <span>{brand?.name ?? "Unknown brand"}</span><span>{project.drafts.length ? `${project.drafts.length} drafts` : "Brief in progress"}</span>
                      </div>
                    </div>
                    <div className="project-card-content">
                      <div className="project-card-heading">
                        <h3>{project.title}</h3>
                        <span className={`status-dot ${project.status.toLowerCase().replace(" ", "-")}`} title={project.status} />
                      </div>
                      <div className="project-card-meta">
                        <span>{brand?.name}</span><span className="meta-divider">·</span><span>{formatRelativeDate(project.createdAt)}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">✳</span>
              <h3>No projects here yet</h3>
              <p>Start with a clear brief and we’ll keep everything organized by brand.</p>
              <button className="secondary-button" onClick={() => setModal("project")}>Create your first project</button>
            </div>
          )}

          <div className="bottom-note">
            <span className="note-icon">✦</span>
            <p><strong>A good brief makes great work.</strong> Add a brand brief once, then use it to guide every project for that client.</p>
            <button onClick={() => setModal("brand")}>Set up a brand <span>→</span></button>
          </div>
        </section>
      </main>

      {modal === "brand" && <BrandModal onClose={() => setModal(null)} onSave={addBrand} />}
      {modal === "project" && (
        <ProjectModal brands={brands} onClose={() => setModal(null)} onSave={addProject} onAddBrand={() => setModal("brand")} />
      )}
      {selectedProject && (
        <ProjectPanel
          project={selectedProject}
          brand={brands.find((item) => item.id === selectedProject.brandId)!}
          onClose={() => setSelectedProjectId(null)}
          onUpdate={updateProject}
        />
      )}
    </div>
  );
}

function BrandModal({ onClose, onSave }: { onClose: () => void; onSave: (brand: Omit<Brand, "id" | "color">) => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [audience, setAudience] = useState("");
  const [voice, setVoice] = useState("");
  const [keyMessage, setKeyMessage] = useState("");
  const [guardrails, setGuardrails] = useState("");
  const [selectedChannels, setSelectedChannels] = useState<Channel[]>(["Instagram", "TikTok"]);

  function toggleChannel(channel: Channel) {
    setSelectedChannels((current) =>
      current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel],
    );
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal-card" onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || !audience.trim() || !voice.trim() || selectedChannels.length === 0) return;
        onSave({ name: name.trim(), category: category.trim() || "Independent brand", audience: audience.trim(), voice: voice.trim(), keyMessage: keyMessage.trim(), guardrails: guardrails.trim(), channels: selectedChannels });
      }}>
        <div className="modal-header">
          <div><div className="eyebrow">YOUR CLIENTS, THEIR VOICE</div><h2>Create a brand brief</h2><p>Give every project a clear point of view to work from.</p></div>
          <button type="button" className="close-button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="form-grid">
          <label className="field full"><span>Brand or client name <b>*</b></span><input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Northstar Coffee" required /></label>
          <label className="field full"><span>Industry or category</span><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="e.g. Food & beverage" /></label>
          <label className="field full"><span>Who are you speaking to? <b>*</b></span><textarea value={audience} onChange={(event) => setAudience(event.target.value)} placeholder="Describe the audience, what they care about, and what they need." required rows={2} /></label>
          <label className="field full"><span>Brand voice <b>*</b></span><input value={voice} onChange={(event) => setVoice(event.target.value)} placeholder="e.g. Warm, direct, quietly confident" required /></label>
          <label className="field full"><span>Key message or offer</span><textarea value={keyMessage} onChange={(event) => setKeyMessage(event.target.value)} placeholder="What should people remember or do?" rows={2} /></label>
          <label className="field full"><span>Things to avoid</span><textarea value={guardrails} onChange={(event) => setGuardrails(event.target.value)} placeholder="Claims, phrases, or topics to avoid." rows={2} /></label>
          <fieldset className="field full channel-field">
            <legend>Where does this brand show up? <b>*</b></legend>
            <div className="channel-options">{channels.map((channel) => (
              <button type="button" key={channel} className={`channel-option ${selectedChannels.includes(channel) ? "active" : ""}`} onClick={() => toggleChannel(channel)}>
                <span className="checkbox-mark">{selectedChannels.includes(channel) ? "✓" : ""}</span>{channel}
              </button>
            ))}</div>
          </fieldset>
        </div>
        <div className="modal-footer"><span>Briefs stay attached to every project for this brand.</span><button className="primary-button" type="submit">Save brand brief <span>→</span></button></div>
      </form>
    </div>
  );
}

function ProjectModal({ brands, onClose, onSave, onAddBrand }: {
  brands: Brand[];
  onClose: () => void;
  onSave: (project: Omit<Project, "id" | "createdAt" | "drafts">) => void;
  onAddBrand: () => void;
}) {
  const [type, setType] = useState<WorkflowType>("repurpose");
  const [brandId, setBrandId] = useState(brands[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [brief, setBrief] = useState("");
  const [error, setError] = useState("");

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!brands.length) {
      setError("Create a brand brief before starting a project.");
      return;
    }
    if (!title.trim()) {
      setError("Add a project name so it’s easy to find later.");
      return;
    }
    if (type === "repurpose" && !sourceText.trim()) {
      setError("Add the source content or transcript you want to repurpose.");
      return;
    }
    if (type === "footage" && !file) {
      setError("Choose a video file to add to this editing brief.");
      return;
    }
    onSave({
      title: title.trim(),
      brandId,
      type,
      status: "Draft",
      sourceText: type === "repurpose" ? sourceText.trim() : brief.trim(),
      fileName: file?.name,
      fileSize: file?.size,
    });
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="modal-card project-modal" onSubmit={submit}>
        <div className="modal-header">
          <div><div className="eyebrow">START WITH THE RIGHT CONTEXT</div><h2>New content project</h2><p>Choose a brand and tell us what you’re making.</p></div>
          <button type="button" className="close-button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <div className="form-grid">
          <label className="field full"><span>Which brand is this for? <b>*</b></span>
            {brands.length ? <select value={brandId} onChange={(event) => setBrandId(event.target.value)}>{brands.map((brand) => <option value={brand.id} key={brand.id}>{brand.name}</option>)}</select> : <button type="button" className="inline-create" onClick={onAddBrand}>＋ Create a brand brief</button>}
          </label>
          <label className="field full"><span>Project name <b>*</b></span><input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Spring launch — short-form social" /></label>
          <fieldset className="field full workflow-field">
            <legend>What are you starting with? <b>*</b></legend>
            <div className="workflow-options">
              <button type="button" className={`workflow-option ${type === "repurpose" ? "active" : ""}`} onClick={() => { setType("repurpose"); setError(""); }}>
                <span className="workflow-icon repurpose-workflow-icon">↗</span><span><strong>Repurpose content</strong><small>Turn a transcript, article, or existing post into new formats.</small></span><span className="radio-mark">{type === "repurpose" ? "●" : "○"}</span>
              </button>
              <button type="button" className={`workflow-option ${type === "footage" ? "active" : ""}`} onClick={() => { setType("footage"); setError(""); }}>
                <span className="workflow-icon footage-workflow-icon">▶</span><span><strong>Edit raw footage</strong><small>Upload a video and share your editing direction.</small></span><span className="radio-mark">{type === "footage" ? "●" : "○"}</span>
              </button>
            </div>
          </fieldset>
          {type === "repurpose" ? (
            <label className="field full"><span>Source material <b>*</b></span><textarea value={sourceText} onChange={(event) => setSourceText(event.target.value)} placeholder="Paste a transcript, article, notes, or a link with a little context..." rows={5} /><small className="field-hint">The source stays with this project so drafts can be traced back to it.</small></label>
          ) : (
            <>
              <label className="field full upload-field">
                <span>Raw footage <b>*</b></span>
                <input type="file" accept="video/*" onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(""); }} />
                <span className={`upload-dropzone ${file ? "has-file" : ""}`}><span className="upload-symbol">{file ? "✓" : "↑"}</span><strong>{file ? file.name : "Choose a video file"}</strong><small>{file ? `${formatBytes(file.size)} · Not uploaded in this demo` : "MP4, MOV, WebM · video is not uploaded in this demo"}</small></span>
              </label>
              <label className="field full"><span>Editing direction</span><textarea value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="What should the editor look for? Add a target length, pacing, moments to keep, or anything to avoid." rows={3} /><small className="field-hint">A clear edit brief helps keep the footage aligned with the brand.</small></label>
            </>
          )}
          {error && <div className="form-error full" role="alert">{error}</div>}
        </div>
        <div className="modal-footer"><span>Brand voice and channel preferences come from the selected brief.</span><button className="primary-button" type="submit">Create project <span>→</span></button></div>
      </form>
    </div>
  );
}

function ProjectPanel({ project, brand, onClose, onUpdate }: {
  project: Project;
  brand: Brand;
  onClose: () => void;
  onUpdate: (project: Project) => void;
}) {
  const [sourceText, setSourceText] = useState(project.sourceText ?? "");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setSourceText(project.sourceText ?? "");
    setNotice("");
  }, [project.id, project.sourceText]);

  function generateDrafts() {
    const source = sourceText.trim();
    if (!source) {
      setNotice("Add source material before creating drafts.");
      return;
    }
    setBusy(true);
    setNotice("");
    window.setTimeout(() => {
      const channelsToDraft = brand.channels.slice(0, 3);
      const excerpt = source.replace(/\s+/g, " ").slice(0, 190).replace(/[.!?]$/, "");
      const drafts = channelsToDraft.map((channel) => ({
        channel,
        text: channel === "LinkedIn"
          ? `${excerpt}.\n\nFor ${brand.name}, this is a reminder that the details matter. ${brand.keyMessage}`
          : `${excerpt}.\n\n${brand.keyMessage}${channel === "Instagram" ? " ✨" : ""}`,
      }));
      onUpdate({ ...project, sourceText, drafts, status: "In review" });
      setNotice("Demo drafts are ready to review. AI generation will connect to your provider in a later step.");
      setBusy(false);
    }, 500);
  }

  function updateDraft(index: number, text: string) {
    const drafts = project.drafts.map((draft, draftIndex) =>
      draftIndex === index ? { ...draft, text } : draft,
    );
    onUpdate({ ...project, drafts, status: "In review" });
  }

  return (
    <div className="panel-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="project-panel">
        <div className="panel-topbar"><span className="panel-label">PROJECT WORKSPACE</span><button className="close-button" onClick={onClose} aria-label="Close">×</button></div>
        <div className="panel-content">
          <div className="panel-brand-line"><span className="brand-monogram" style={{ backgroundColor: brand.color }}>{brand.name.slice(0, 1)}</span><span>{brand.name}</span><span className="panel-dot">·</span><span>{project.type === "repurpose" ? "Repurpose content" : "Raw footage edit"}</span></div>
          <h2 className="panel-title">{project.title}</h2>
          <div className="panel-meta"><span className={`status-badge ${project.status.toLowerCase().replace(" ", "-")}`}><span />{project.status}</span><span>Created {formatRelativeDate(project.createdAt)}</span></div>

          <section className="brief-summary">
            <div className="panel-section-heading"><div><span className="step-number">01</span><h3>Brand brief</h3></div><span className="brief-attached">ATTACHED</span></div>
            <div className="brief-card">
              <div className="brief-row"><span>Audience</span><p>{brand.audience}</p></div>
              <div className="brief-row"><span>Voice</span><p>{brand.voice}</p></div>
              {brand.keyMessage && <div className="brief-row"><span>Key message</span><p>{brand.keyMessage}</p></div>}
              {brand.guardrails && <div className="brief-row"><span>Avoid</span><p>{brand.guardrails}</p></div>}
              <div className="brief-channels"><span>CHANNELS</span>{brand.channels.map((channel) => <span className="mini-channel" key={channel}>{channel}</span>)}</div>
            </div>
          </section>

          <section className="source-section">
            <div className="panel-section-heading"><div><span className="step-number">02</span><h3>{project.type === "repurpose" ? "Source material" : "Footage & edit brief"}</h3></div></div>
            {project.type === "repurpose" ? (
              <textarea className="source-editor" value={sourceText} onChange={(event) => setSourceText(event.target.value)} placeholder="Add the transcript, article, notes, or source content..." rows={5} />
            ) : (
              <div className="footage-reference"><span className="file-icon">▶</span><div><strong>{project.fileName || "No footage selected"}</strong><span>{formatBytes(project.fileSize)} · File reference only in this demo</span></div></div>
            )}
            {project.type === "footage" && project.sourceText && <p className="edit-direction"><strong>Editing direction</strong>{project.sourceText}</p>}
            <div className="panel-action-row">
              <span className="helper-text">{project.type === "repurpose" ? "Keep the original context intact." : "Raw video stays on your device in this demo."}</span>
              {project.type === "repurpose" && <button className="secondary-button compact" onClick={() => onUpdate({ ...project, sourceText })}>Save source</button>}
            </div>
          </section>

          <section className="drafts-section">
            <div className="panel-section-heading"><div><span className="step-number">03</span><h3>Content drafts</h3></div><span className="draft-count-label">{project.drafts.length ? `${project.drafts.length} DRAFTS` : "NOT STARTED"}</span></div>
            {project.type === "footage" ? (
              <div className="coming-soon"><span>✦</span><div><strong>Editing workflow is ready for its next step.</strong><p>Connect a video-processing service to create clips, captions, and edit suggestions from uploaded footage.</p></div></div>
            ) : project.drafts.length ? (
              <div className="draft-list">{project.drafts.map((draft, index) => (
                <label className="draft-card" key={`${draft.channel}-${index}`}><span className="draft-card-top"><strong>{draft.channel}</strong><span>EDITABLE DRAFT</span></span><textarea value={draft.text} onChange={(event) => updateDraft(index, event.target.value)} rows={4} /></label>
              ))}</div>
            ) : (
              <div className="draft-placeholder"><span>✳</span><p>Your approved brand brief and source will guide each channel-specific draft.</p></div>
            )}
            {project.type === "repurpose" && (
              <div className="generate-row">
                <button className="primary-button" disabled={busy} onClick={generateDrafts}>{busy ? "Preparing drafts…" : project.drafts.length ? "Regenerate drafts" : "Generate draft ideas"} <span>→</span></button>
                <span>Human review before anything goes out.</span>
              </div>
            )}
            {project.drafts.length > 0 && <div className="approval-row"><span>{project.status === "Approved" ? "Approved for the next step." : "Ready for your review?"}</span><button className={project.status === "Approved" ? "approved-button" : "secondary-button compact"} onClick={() => onUpdate({ ...project, status: project.status === "Approved" ? "In review" : "Approved" })}>{project.status === "Approved" ? "✓ Approved" : "Approve drafts"}</button></div>}
            {notice && <p className="notice-message" role="status">{notice}</p>}
          </section>
        </div>
      </aside>
    </div>
  );
}

export default App;
