import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, Boxes, Check, ChevronDown, CircleAlert, CloudUpload, FileCode2, FileSearch, FileText, FolderGit2, Gauge, GitBranch, LoaderCircle, Radar, RefreshCw, ShieldCheck, ShieldHalf, Sparkles, TriangleAlert } from 'lucide-react';
import { apiClient, ApiError } from './api/client';
import type { ArchitectureReport, EnrichedFinding, HealthResponse, ScanReport } from './types/schemas';
import { PdfCanvasViewer } from './components/reports/PdfCanvasViewer';
import './App.css';
import './Findings.css';

type ServiceState = 'checking' | 'online' | 'offline';
const samplePath = 'C:\\path\\to\\your\\project';

function App() {
  const [target, setTarget] = useState('');
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthState, setHealthState] = useState<ServiceState>('checking');
  const [architecture, setArchitecture] = useState<ArchitectureReport | null>(null);
  const [report, setReport] = useState<ScanReport | null>(null);
  const [recentReports, setRecentReports] = useState<ScanReport[]>([]);
  const [scanMode, setScanMode] = useState<'quick' | 'standard' | 'deep'>('standard');
  const [llmEnabled, setLlmEnabled] = useState(true);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [busy, setBusy] = useState<'map' | 'scan' | 'upload' | null>(null);
  const [error, setError] = useState('');
  const [pdfReady, setPdfReady] = useState(false);
  const [pdfError, setPdfError] = useState('');
  const [pdfRetry, setPdfRetry] = useState(0);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);

  const refreshHealth = useCallback(async () => {
    setHealthState('checking');
    try { const result = await apiClient.getHealth(); setHealth(result); setHealthState('online'); }
    catch { setHealth(null); setHealthState('offline'); }
  }, []);
  useEffect(() => { void refreshHealth(); const timer = window.setInterval(() => void refreshHealth(), 15000); return () => window.clearInterval(timer); }, [refreshHealth]);

  useEffect(() => {
    if (!report) { setPdfReady(false); setPdfError(''); setPdfBlob(null); return; }
    let stopped = false; let timer: number | undefined;
    let attempts = 0;
    setPdfError('');
    const poll = async () => {
      try { const blob = await apiClient.downloadReportPdf(report.scan_id); if (stopped) return; setPdfBlob(blob); setPdfReady(true); }
      catch (e) {
        if (stopped) return;
        if (e instanceof ApiError && e.status === 202 && attempts < 8) {
          attempts += 1;
          timer = window.setTimeout(poll, 1000 + attempts * 500);
        } else {
          setPdfError(e instanceof Error ? e.message : 'The report could not be loaded.');
        }
      }
    };
    setPdfBlob(null); setPdfReady(false); void poll();
    return () => { stopped = true; if (timer) window.clearTimeout(timer); };
  }, [report, pdfRetry]);

  const severity = useMemo(() => report ? [
    { name: 'Critical', count: report.summary.critical, color: '#b54233' },
    { name: 'High', count: report.summary.high, color: '#d47b3d' },
    { name: 'Medium', count: report.summary.medium, color: '#c29b36' },
    { name: 'Low', count: report.summary.low, color: '#52866e' },
  ] : [], [report]);
  const maxSeverity = Math.max(1, ...severity.map((x) => x.count));
  const filteredFindings = report?.findings
    .filter((finding) => severityFilter === 'ALL' || finding.risk_category === severityFilter)
    .sort((a, b) => b.risk_score - a.risk_score) ?? [];
  const isUrl = /^https?:\/\//i.test(target.trim());
  const isApiSpec = /\.(json|ya?ml)$/i.test(target.trim());
  const reportTargetLabel = report ? getTargetLabel(report.target) : '';
  const executiveSummary = report?.executive_summary?.replaceAll(report.target, reportTargetLabel) ?? '';

  const inspectArchitecture = async () => {
    if (!target.trim()) { setError('Enter a project folder path to map its architecture.'); return; }
    if (isUrl || isApiSpec) { setError('Architecture mapping reads source files. Enter a local project folder path.'); return; }
    setBusy('map'); setError('');
    try { const data = await apiClient.inspectArchitecture(target.trim()); setArchitecture(data); setReport(null); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not inspect this project.'); }
    finally { setBusy(null); }
  };
  const runScan = async () => {
    if (!target.trim()) { setError('Enter a project folder path or website URL first.'); return; }
    if (!health) { setError('The API is offline. Start the backend and refresh its status before scanning.'); return; }
    setBusy('scan'); setError('');
    try { const data = await apiClient.triggerScan({ target: target.trim(), config: { scan_mode: scanMode, llm: { enabled: llmEnabled } } }); setReport(data); setRecentReports((items) => [data, ...items.filter((item) => item.scan_id !== data.scan_id)].slice(0, 6)); }
    catch (e) { setError(e instanceof Error ? e.message : 'The scan could not complete.'); }
    finally { setBusy(null); }
  };
  const uploadArchive = async (file?: File) => {
    if (!file) return;
    setBusy('upload'); setError('');
    try { const result = await apiClient.uploadWorkspace(file); setTarget(result.target_path); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Project upload failed.'); }
    finally { setBusy(null); }
  };

  return <div className="app-frame">
    <header className="topbar">
      <a className="brand" href="#home" onClick={() => { setReport(null); setArchitecture(null); }} aria-label="Signal home">
        <span className="brand-mark"><ShieldHalf size={18} strokeWidth={1.8}/></span>
        <span>Security Signal Engine</span>
      </a>
      <div className="topbar-right">
        <span className="environment-label"><span className="env-dot"/> LOCAL WORKSPACE</span>
        <button className="icon-button" aria-label="Refresh system status" onClick={() => void refreshHealth()}><RefreshCw size={15}/></button>
        <div className={`system-health ${healthState}`} role="status" aria-live="polite" tabIndex={0} title={healthState === 'offline' ? 'Backend is not reachable' : undefined}>
          <span className="health-lamp"/><span>{healthState === 'checking' ? 'Checking systems' : healthState === 'online' ? 'API online' : 'Backend offline'}</span>
          <ChevronDown size={13}/>
          <div className="health-popover">
            <div className="health-row"><span>Analysis API</span><b className={health ? 'good' : 'bad'}>{health ? 'Operational' : 'Offline'}</b></div>
            <div className="health-row"><span>LLM enrichment · Ollama</span><b className={health?.llm_available ? 'good' : health ? 'soft' : 'bad'}>{!health ? 'Unknown' : health.llm_available ? 'Available' : 'Fallback mode'}</b></div>
            <div className="health-row"><span>Semgrep</span><b className={health?.scanners_available.includes('semgrep') ? 'good' : health ? 'soft' : 'bad'}>{!health ? 'Unknown' : health.scanners_available.includes('semgrep') ? 'Available' : 'Not installed'}</b></div>
            <small>Checks refresh every 15 seconds.</small>
          </div>
        </div>
      </div>
    </header>

    <main id="home">
      {!report && <>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-line"/>APPLICATION SECURITY · MADE CLEAR</div>
            <h1>Know what puts{' '}<br/>your business <em>at risk.</em></h1>
            <p className="hero-description">Trace the shape of your application. Surface security issues with evidence. Give your team a clear next step.</p>
            <div className="hero-footnote"><ShieldCheck size={15}/><span>Runs against your local codebase. Your source stays in your environment.</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit orbit-three"/>
            <div className="hero-center"><ShieldCheck size={30} strokeWidth={1.3}/></div>
            <div className="orbit-node node-a"><FileCode2 size={16}/></div><div className="orbit-node node-b"><GitBranch size={16}/></div><div className="orbit-node node-c"><Boxes size={16}/></div><div className="orbit-node node-d"><Radar size={16}/></div>
            <span className="art-caption">SOURCE → SIGNAL → ACTION</span>
          </div>
        </section>

        <section className="workspace-card" aria-label="Choose a project to review">
          <div className="workspace-heading"><div className="workspace-icon"><FolderGit2 size={19}/></div><div><h2>Start with a project</h2><p>Point to a local folder, or upload a ZIP archive.</p></div><span className="step-tag">01 <span>SELECT</span></span></div>
          <div className="target-row"><div className="input-wrap"><span className="input-prefix"><FolderGit2 size={16}/></span><input value={target} onChange={(e) => setTarget(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { if (isApiSpec) void runScan(); else void inspectArchitecture(); } }} placeholder="Project folder, OpenAPI file, or https://website.com" aria-label="Project folder path, API specification, or website URL"/><span className="input-type">{target ? isUrl ? 'LIVE SITE' : isApiSpec ? 'API SPEC' : 'LOCAL PROJECT' : 'PATH / URL'}</span></div><button className="upload-button" onClick={() => document.getElementById('archive-upload')?.click()} disabled={busy !== null}><CloudUpload size={16}/><span>{busy === 'upload' ? 'Uploading…' : 'Upload ZIP'}</span></button><input id="archive-upload" type="file" accept=".zip,application/zip" hidden onChange={(e) => { void uploadArchive(e.target.files?.[0]); e.currentTarget.value = ''; }}/></div>
          <div className="workspace-actions"><button className="button-primary" onClick={() => void inspectArchitecture()} disabled={busy !== null || healthState === 'offline' || isApiSpec}>{busy === 'map' ? <LoaderCircle className="spin" size={16}/> : <GitBranch size={16}/>} Map project structure <ArrowRight size={15}/></button><button className="button-text" onClick={() => void runScan()} disabled={busy !== null || !target.trim() || healthState !== 'online'}>{busy === 'scan' ? <><LoaderCircle className="spin" size={15}/> Scanning…</> : <><ShieldCheck size={16}/> {isApiSpec ? 'Review API specification' : 'Run security scan'}</>}</button></div>
          <div className="scan-options"><label>Scan depth<select value={scanMode} onChange={(e) => setScanMode(e.target.value as typeof scanMode)}><option value="quick">Quick</option><option value="standard">Standard</option><option value="deep">Deep</option></select></label><label className="llm-toggle"><input type="checkbox" checked={llmEnabled} onChange={(e) => setLlmEnabled(e.target.checked)}/><span>LLM explanations</span><small>{health?.llm_available ? 'Ollama available' : 'Uses fallback if unavailable'}</small></label></div>
          {!target && <div className="path-hint">Example: <code>{samplePath}</code><span>·</span>Path must be accessible to the API server.</div>}
          {error && <div className="inline-error"><CircleAlert size={15}/>{error}</div>}
        </section>

        {architecture ? <ArchitecturePanel data={architecture} onScan={() => void runScan()} scanDisabled={busy !== null || healthState !== 'online'} /> : <>
          <section className="how-section"><div className="section-heading"><div><span className="eyebrow compact">A CLEARER WAY TO REVIEW RISK</span><h2>From codebase to clear action.</h2></div><span className="section-note">THREE STEPS · ONE REPORT</span></div><div className="steps-grid">
            <article className="step-card"><span className="step-number">01</span><FileSearch size={19}/><h3>Map the structure</h3><p>See source files, import relationships and patterns that deserve a closer security review.</p></article>
            <article className="step-card"><span className="step-number">02</span><Activity size={19}/><h3>Validate the signals</h3><p>Run static and application checks, then deduplicate and prioritize the evidence.</p></article>
            <article className="step-card"><span className="step-number">03</span><FileText size={19}/><h3>Make a plan</h3><p>Understand likely business consequences, specific fixes and what to verify next.</p></article>
          </div></section>
          <section className="principle-strip"><div><span className="principle-icon"><Gauge size={17}/></span><div><b>Evidence before urgency</b><span>Static review candidates stay distinct from confirmed vulnerabilities.</span></div></div><div><span className="principle-icon"><ShieldCheck size={17}/></span><div><b>Business context, without guesswork</b><span>Impact explains what is known and what still needs validation.</span></div></div><div><span className="principle-icon"><Sparkles size={17}/></span><div><b>Local-first analysis</b><span>Ollama can enrich findings. Deterministic analysis works without it.</span></div></div></section>
        </>}
        {recentReports.length > 0 && <section className="recent-section"><div className="section-heading"><div><span className="eyebrow compact">THIS SESSION</span><h2>Recent reviews</h2></div><span className="section-note">{recentReports.length} SAVED IN THIS SESSION</span></div><div className="recent-list">{recentReports.map((item) => <button key={item.scan_id} className="recent-item" onClick={() => { setTarget(item.target); setReport(item); }}><span className="recent-icon"><FileText size={15}/></span><span className="recent-copy"><b>{item.target.split(/[\\/]/).filter(Boolean).pop() || item.target}</b><small>{new Date(item.timestamp).toLocaleString()} · {item.findings.length} findings</small></span><span className="recent-count">{item.summary.critical + item.summary.high} high priority</span><ArrowRight size={14}/></button>)}</div></section>}
      </>}

      {report && <section className="results-view">
        <div className="results-top">
          <button className="back-link" onClick={() => setReport(null)}>← Back to workspace</button>
          <nav className="results-actions" aria-label="Report sections">
            <a className="button-outline" href="#scan-overview">Overview</a>
            <a className="button-outline" href="#scan-findings">Findings ({report.findings.length})</a>
            <a className="button-outline" href="#scan-coverage">Coverage</a>
            <a className="button-outline" href="#scan-report">PDF report</a>
            <a className="button-outline pdf-download" href={apiClient.getReportPdfUrl(report.scan_id)} download={`security-scan-${report.scan_id}.pdf`}><FileText size={15}/> Download PDF</a>
          </nav>
        </div>
        <div className="result-heading"><div><div className="eyebrow compact">SECURITY REVIEW · {new Date(report.timestamp).toLocaleDateString()}</div><h1>{reportTargetLabel}</h1><p>{executiveSummary || 'Scan complete. Review evidence and coverage before drawing conclusions.'}</p></div><div className="scan-stamp"><span className="status-check"><Check size={15}/></span><span><b>Review complete</b><small>{(report.scan_duration_ms / 1000).toFixed(1)} seconds</small></span></div></div>
        <div className="metric-row"><Metric label="TOTAL SIGNALS" value={report.summary.after_dedup} icon={<Radar size={16}/>} /><Metric label="HIGH PRIORITY" value={report.summary.critical + report.summary.high} icon={<TriangleAlert size={16}/>} emphasis/><Metric label="DEDUPLICATED" value={`${report.summary.total_raw ? Math.round((1-report.summary.after_dedup/report.summary.total_raw)*100) : 0}%`} icon={<Boxes size={16}/>} /><Metric label="SCANNERS" value={report.scanners_used.length || 'Built-in'} icon={<Activity size={16}/>} /></div>
        <div className="result-grid" id="scan-overview">
          <section className="panel distribution-panel"><PanelHeading icon={<Gauge size={17}/>} label="FINDING PROFILE" title="Severity distribution"/><div className="severity-bars">{severity.map((item) => <div className="severity-line" key={item.name}><span>{item.name}</span><div className="bar-track"><i style={{ width: `${Math.max(item.count ? 5 : 0, item.count/maxSeverity*100)}%`, background: item.color }}/></div><b>{item.count}</b></div>)}</div><div className="chart-foot"><span>{report.summary.after_dedup} unique findings</span><span>Risk scored</span></div></section>
          <section className="panel priority-panel"><PanelHeading icon={<ArrowUpRight size={17}/>} label="NEXT ACTION" title="Priority vulnerabilities"/>{report.findings.length ? report.findings.slice().sort((a,b)=>b.risk_score-a.risk_score).slice(0,3).map((f,i)=><a className="priority-item" key={f.id} href="#scan-findings"><span className={`priority-index priority-${f.risk_category.toLowerCase()}`}>0{i+1}</span><span className="priority-copy"><b>{getFindingTitle(f, report.target)}</b><small>{getFindingPath(f.file, report.target)}:{f.line_start} · {f.risk_category} · {f.verification_status || 'UNCONFIRMED'}</small><span className="priority-fix"><strong>Recommended fix</strong>{f.fix_suggestion?.trim() || 'Review the affected code path and apply the framework’s built-in security controls. Add a regression test for the evidenced behavior.'}</span></span><ArrowUpRight size={15}/></a>) : <p className="empty-note">No findings were reported by the configured scanners.</p>}</section>
        </div>
        <section className="panel findings-panel" id="scan-findings"><div className="findings-toolbar"><PanelHeading icon={<FileSearch size={17}/>} label="EVIDENCE REGISTER" title={`${report.findings.length} findings`} /><label>Severity<select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}><option value="ALL">All levels</option><option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label></div>{filteredFindings.length ? filteredFindings.map((f) => <FindingEntry key={f.id} finding={f} target={report.target}/>) : <p className="empty-note">No findings at this severity. Check scan coverage before treating this as a clean bill of health.</p>}</section>
        <div id="scan-coverage"><OwaspCoveragePanel report={report}/></div>
        <section className="report-panel panel" id="scan-report"><div className="report-heading-row"><div><PanelHeading icon={<FileText size={17}/>} label="GENERATED ARTIFACT" title="Security report"/><p className="report-subtitle">A portable, evidence-linked summary of this scan.</p></div>{pdfReady && <a className="button-outline pdf-download" href={apiClient.getReportPdfUrl(report.scan_id)} download={`security-scan-${report.scan_id}.pdf`}><FileText size={15}/> Download PDF</a>}</div>{pdfReady && pdfBlob ? <PdfCanvasViewer key={report.scan_id} blob={pdfBlob}/> : pdfError ? <div className="pdf-error" role="alert"><CircleAlert size={18}/><div><b>PDF report unavailable</b><p>{pdfError}</p><button className="button-outline" onClick={() => setPdfRetry((count) => count + 1)}>Try again</button></div></div> : <div className="pdf-placeholder"><LoaderCircle className="spin" size={18}/>Preparing the PDF report…</div>}</section>
      </section>}
    </main>
    <footer><a className="brand footer-brand" href="#home"><span className="brand-mark"><ShieldHalf size={15}/></span><span>Security Signal Engine</span></a><span>Security review, grounded in evidence.</span><a href="/api/v1/docs" target="_blank" rel="noreferrer">API documentation ↗</a></footer>
  </div>;
}

function Metric({ label, value, icon, emphasis = false }: {label:string;value:string|number;icon:ReactNode;emphasis?:boolean}) { return <div className={`metric-card ${emphasis?'metric-emphasis':''}`}><div className="metric-label">{icon}{label}</div><b>{value}</b></div>; }
function PanelHeading({ icon, label, title }: {icon:ReactNode;label:string;title:string}) { return <div className="panel-heading"><span className="panel-icon">{icon}</span><div><small>{label}</small><h2>{title}</h2></div></div>; }

function getTargetLabel(target: string): string {
  return target.replace(/[\\/]+$/, '').split(/[\\/]/).filter(Boolean).pop() || target;
}

function getFindingPath(filename: string, target: string): string {
  const path = filename.replace(/\\/g, '/');
  const root = target.replace(/\\/g, '/').replace(/\/$/, '');
  if (root && path.toLowerCase().startsWith(`${root.toLowerCase()}/`)) return path.slice(root.length + 1);
  if (/^[A-Za-z]:\//.test(path) || path.startsWith('/')) return path.split('/').filter(Boolean).pop() || path;
  return path.replace(/^\.\//, '');
}

function getFindingTitle(f: EnrichedFinding, target: string): string {
  const title = f.title || f.vuln_type.replaceAll('_', ' ');
  return f.file ? title.replaceAll(f.file, getFindingPath(f.file, target)) : title;
}

function FindingEntry({ finding: f, target }: {finding:EnrichedFinding;target:string}) {
  const recommendation = f.fix_suggestion?.trim() || 'Review the affected code path and apply the framework’s built-in security controls. Add a regression test for the evidenced behavior.';
  return <article className="finding-row"><div className={`severity-mark ${f.risk_category.toLowerCase()}`}/><div className="finding-main"><div className="finding-title-row"><h3>{getFindingTitle(f, target)}</h3><span className={`finding-badge ${f.risk_category.toLowerCase()}`}>{f.risk_category} · {Math.round(f.risk_score*100)}%</span><span className="verification-badge">{f.verification_status || 'UNCONFIRMED'}</span></div><p>{f.llm_explanation || f.description}</p><div className="finding-path"><code>{getFindingPath(f.file, target)}:{f.line_start}</code><span>{f.vuln_type.replaceAll('_',' ')}</span>{f.cwe_id && <span>{f.cwe_id}</span>}{f.owasp_category && <span>{f.owasp_category}</span>}<span>{Math.round(f.confidence*100)}% scanner confidence</span></div>{f.business_impact && <div className="impact-note"><b>BUSINESS CONTEXT</b><span>{f.business_impact}</span></div>}<section className="fix-note" aria-label="Fix recommendation"><b>RECOMMENDED FIX</b><p>{recommendation}</p></section><details className="evidence-details"><summary>Evidence & validation details</summary><div className="evidence-grid"><div><b>ATTACK PATH</b><p>{f.attack_path || 'Not established from supplied evidence.'}</p></div><div><b>VERIFICATION</b><p>{f.verification_evidence || 'No runtime verification evidence supplied.'}</p></div><div><b>NEXT SAFE TEST</b><p>{f.next_test || 'Review the source path and add a bounded regression test.'}</p></div><div><b>DETECTION SOURCES</b><p>{f.sources.join(', ') || 'Scanner source not reported.'}</p></div></div>{f.code_snippet && <pre className="code-evidence"><code>{f.code_snippet}</code></pre>}</details></div></article>;
}

function OwaspCoveragePanel({ report }: {report:ScanReport}) {
  const coverage = report.owasp_coverage ?? [];
  const gaps = report.coverage_gaps ?? [];
  if (!coverage.length && !gaps.length) return null;
  return <section className="panel owasp-panel"><PanelHeading icon={<ShieldCheck size={17}/>} label="ASSESSMENT COVERAGE" title="OWASP coverage & open gaps"/><p className="coverage-intro">Coverage indicates assessment depth, not that a category is vulnerability-free.</p>{coverage.length > 0 && <div className="coverage-grid">{coverage.map((item) => <div className="coverage-item" key={item.category_id}><div><b>{item.category_id}</b><span>{item.category_name}</span><small>{item.findings_count} findings · {item.coverage}</small></div><i className={item.coverage.toLowerCase().replaceAll(' ','-')}/></div>)}</div>}{gaps.length > 0 && <div className="coverage-gaps"><b>REQUIRES MORE COVERAGE</b>{gaps.map((gap) => <div key={`${gap.category}-${gap.status}`}><span>{gap.category} · {gap.status.replaceAll('_',' ')}</span><p>{gap.reason} {gap.recommendation}</p></div>)}</div>}</section>;
}

function ArchitecturePanel({ data, onScan, scanDisabled }: {data:ArchitectureReport;onScan:()=>void;scanDisabled:boolean}) {
  const nodes = data.nodes.slice(0, 32);
  const positions = new Map(nodes.map((node, i) => [node.id, { x: 54 + (i % 4)*225, y: 42 + Math.floor(i/4)*63 }]));
  const categories = [...new Set(nodes.map((n) => n.kind))];
  return <section className="architecture-result">
    <div className="architecture-heading"><div><span className="eyebrow compact">SOURCE MAP · {data.project}</span><h2>A map of your application.</h2><p>{data.files_seen.toLocaleString()} source files reviewed · {data.edges.length} local import relationships mapped</p></div><button className="button-primary" onClick={onScan} disabled={scanDisabled}><ShieldCheck size={16}/> Run security scan <ArrowRight size={15}/></button></div>
    <div className="architecture-stats"><div><b>{data.files_seen}</b><span>Source files</span></div><div><b>{categories.length}</b><span>Code areas</span></div><div><b>{data.review_candidates.length}</b><span>Review signals</span></div></div>
    <div className="architecture-layout"><section className="panel graph-panel"><PanelHeading icon={<GitBranch size={17}/>} label="PROJECT STRUCTURE" title="File relationships"/><div className="map-scroll"><svg viewBox="0 0 970 550" role="img" aria-label="Source file import relationship diagram" className="architecture-svg"><defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7" fill="none" stroke="#aab3ac" strokeWidth="1"/></marker></defs>{data.edges.map((edge,i)=>{const a=positions.get(edge.from),b=positions.get(edge.to);return a&&b?<path key={i} d={`M ${a.x+150} ${a.y+14} C ${a.x+188} ${a.y+14}, ${b.x-18} ${b.y+14}, ${b.x-5} ${b.y+14}`} fill="none" stroke="#c5cec8" strokeWidth="1.2" markerEnd="url(#arrow)"/>:null})}{nodes.map((node)=>{const pos=positions.get(node.id)!;return <g key={node.id}><rect x={pos.x} y={pos.y} width="155" height="30" rx="6" className={`map-node ${node.review_signals?'map-risk':''}`}/><circle cx={pos.x+12} cy={pos.y+15} r="3.5" className={node.review_signals?'node-risk-dot':'node-dot'}/><text x={pos.x+22} y={pos.y+19} className="map-node-label">{node.file.length>19?`…${node.file.slice(-17)}`:node.file}</text></g>})}</svg></div><div className="graph-legend"><span><i className="legend-dot standard"/>Source file</span><span><i className="legend-dot risk"/>Has a review signal</span><span><i className="legend-line"/>Local import</span><span>{data.files_mapped} of {data.files_seen} shown</span></div></section>
      <section className="panel area-panel"><PanelHeading icon={<Boxes size={17}/>} label="CODE AREAS" title="Application surface"/><div className="area-list">{categories.map((category)=>{const group=nodes.filter((n)=>n.kind===category);return <div className="area-row" key={category}><span className="area-bullet"/><span>{category}</span><b>{group.length}</b><small>{group.reduce((s,n)=>s+n.imports,0)} imports</small></div>})}</div><div className="map-note"><ShieldCheck size={15}/><span>Relationships use local import references. Dynamic calls and runtime routes may not appear in this map.</span></div></section></div>
    <section className="panel candidates-panel"><PanelHeading icon={<TriangleAlert size={17}/>} label="MANUAL REVIEW QUEUE" title="Files worth checking"/><p className="candidate-intro">These source patterns deserve review. They are leads for the scanner, not confirmed vulnerabilities.</p>{data.review_candidates.length ? data.review_candidates.slice(0,8).map((candidate,i)=><div className="candidate-row" key={`${candidate.file}-${candidate.line}-${i}`}><span className="candidate-line">{String(i+1).padStart(2,'0')}</span><div><b>{candidate.signal}</b><a href="#findings">{candidate.file}:{candidate.line}</a><p>{candidate.rationale}</p></div><ArrowDownRight size={15}/></div>) : <div className="no-candidates"><ShieldCheck size={19}/><span>No configured review patterns matched. Run a full scan to assess additional vulnerability classes.</span></div>}<div className="review-disclaimer">{data.notice}</div></section>
  </section>;
}

export default App;



