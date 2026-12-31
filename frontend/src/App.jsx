import { useEffect, useState } from 'react';
import { checkOffer, createReport, searchReports, getStats, approveReport } from './services/api.js';
import { localScore } from './services/localScoring.js';

const SAMPLE_FAKE = {
  companyName: 'ABC Solutions',
  message:
    'Congratulations! Guaranteed job, no interview. Salary Rs 150000 per month. ' +
    'Pay Rs 2000 training fee today only to confirm your seat. Limited seats, hurry. ' +
    'Contact on WhatsApp or hr.abc@gmail.com',
  contactEmail: 'hr.abc@gmail.com',
  contactPhone: '9876543210',
  websiteUrl: '',
};

const SAMPLE_REAL = {
  companyName: 'Infosys',
  message:
    'Dear candidate, your interview is scheduled on Monday at 10 AM. Please carry your ' +
    'resume and a government ID. Interview details are also available on our careers page.',
  contactEmail: 'careers@infosys.com',
  contactPhone: '',
  websiteUrl: 'https://www.infosys.com/careers',
};

const EMPTY = { companyName: '', message: '', contactEmail: '', contactPhone: '', websiteUrl: '' };

const WARNING_SIGNS = [
  ['💸', 'Advance training fees', 'Genuine employers do not charge candidates to get a job.'],
  ['🔐', 'OTP requests', 'No recruiter needs your OTP or verification code.'],
  ['✉️', 'Fake email domains', 'Check that the email domain matches the official website.'],
  ['🔗', 'Shortened links', 'Short links hide the real website behind them.'],
  ['📱', 'Personal UPI payments', 'Companies do not collect job fees on personal UPI IDs.'],
  ['💰', 'Unrealistic salary', 'Very high pay with no interview is a common trap.'],
];

const EDUCATION = [
  ['💸', 'Why companies do not charge fees', 'Hiring costs are paid by the employer. A training fee, security deposit or refundable amount before joining is a strong warning sign.'],
  ['✉️', 'Spot fake recruiter emails', 'Compare the email domain with the official website. hr@company.com and hr@company-careers.xyz are not the same.'],
  ['🔐', 'Never share an OTP', 'An OTP proves it is you. Sharing it can give a scammer access to your bank or accounts.'],
  ['🌐', 'Verify the official website', 'Search the company yourself and open its careers page. Do not trust only the link sent in the message.'],
  ['🎓', 'Suspicious internships', 'Be careful with guaranteed selection, no interview, and payment for certificates or offer letters.'],
  ['🏠', 'Fake work-from-home offers', 'Easy tasks with very high daily pay, plus a joining fee, usually means the fee is the real target.'],
];

export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const [report, setReport] = useState({ companyName: '', contactEmail: '', contactPhone: '', description: '' });
  const [reportMsg, setReportMsg] = useState('');

  const [query, setQuery] = useState('');
  const [reports, setReports] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [stats, setStats] = useState(null);
  const [admin, setAdmin] = useState({ reportId: '', adminKey: '' });
  const [adminMsg, setAdminMsg] = useState('');

  useEffect(() => {
    getStats().then((res) => setStats(res.data)).catch(() => setStats(null));
    searchReports('').then((res) => setReports(res.data)).catch(() => setReports([]));
  }, []);

  const update = (field) => (event) =>
    setForm((prev) => ({ ...prev, [field]: event.target.value }));

  function handleClear() {
    setForm(EMPTY);
    setResult(null);
    setError('');
  }

  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setForm((prev) => ({ ...prev, message: text }));
    } catch {
      setError('Clipboard access was blocked. Please paste the message manually with Ctrl+V.');
    }
  }

  async function handleCopyResult() {
    if (!result) return;
    const text =
      `JobShield result: ${result.riskLevel} RISK (${result.riskScore}/100)\n` +
      `Reasons:\n- ${result.reasons.join('\n- ')}\n` +
      `Advice: ${result.advice}`;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleCheck(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    if (form.message.trim().length < 20) {
      setError('Please paste the full job message (at least 20 characters).');
      return;
    }
    setLoading(true);
    try {
      const res = await checkOffer(form);
      setResult(res.data);
    } catch {
      setResult(localScore(form));
    } finally {
      setLoading(false);
    }
  }

  async function handleReport(event) {
    event.preventDefault();
    setReportMsg('');
    try {
      await createReport(report);
      setReportMsg('✓ Report submitted. It will appear publicly after admin approval.');
      setReport({ companyName: '', contactEmail: '', contactPhone: '', description: '' });
    } catch (err) {
      setReportMsg(err.response?.data?.error || 'Could not submit report. Is the backend running?');
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    setSearching(true);
    setSearchError('');
    try {
      const res = await searchReports(query);
      setReports(res.data);
    } catch {
      setReports([]);
      setSearchError('Search could not be completed. Please try again in a moment.');
    } finally {
      setSearching(false);
    }
  }

  async function handleApprove(event) {
    event.preventDefault();
    setAdminMsg('');
    try {
      await approveReport(admin.reportId, admin.adminKey);
      setAdminMsg(`Report ${admin.reportId} approved and now public.`);
      const res = await searchReports('');
      setReports(res.data);
    } catch (err) {
      setAdminMsg(err.response?.data?.error || 'Approval failed. Check report ID and admin key.');
    }
  }

  const riskLabel = result
    ? result.riskLevel === 'MEDIUM' ? 'MODERATE RISK' : `${result.riskLevel} RISK`
    : '';

  return (
    <div className="page" id="home">
      <nav className="navbar" aria-label="Main navigation">
        <a className="brand" href="#home">🛡️ JobShield</a>
        <button
          type="button"
          className="menu-button"
          aria-label="Open navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          ☰
        </button>
        <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <a href="#check" onClick={() => setMenuOpen(false)}>Check an Offer</a>
          <a href="#search" onClick={() => setMenuOpen(false)}>Search Scams</a>
          <a href="#report" onClick={() => setMenuOpen(false)}>Report a Scam</a>
          <a href="#how" onClick={() => setMenuOpen(false)}>How It Works</a>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-text">
          <p className="eyebrow">Your first step towards a safer job search</p>
          <h1>Verify the offer <span className="accent">before you trust it.</span></h1>
          <p className="hero-sub">
            Not every job opportunity is genuine. Check suspicious job and internship
            offers before sharing your documents, paying money or trusting an unknown recruiter.
          </p>
          <div className="hero-actions">
            <a className="primary button-link" href="#check">🛡️ Check an Offer</a>
            <a className="secondary button-link" href="#how">How It Works</a>
          </div>
          {stats && (
            <div className="stats">
              <span><strong>{stats.totalChecks}</strong> offers checked</span>
              <span><strong>{stats.highRiskChecks}</strong> high-risk found</span>
              <span><strong>{stats.approvedReports}</strong> scams reported</span>
            </div>
          )}
        </div>
        <div className="hero-panel" aria-hidden="true">
          <div className="shield-badge">🛡️</div>
          <p className="panel-title">Scam risk report</p>
          <div className="panel-row"><span>Training fee asked</span><strong className="danger">+35</strong></div>
          <div className="panel-row"><span>Personal email domain</span><strong className="warn">+20</strong></div>
          <div className="panel-row"><span>Shortened link</span><strong className="warn">+15</strong></div>
          <div className="panel-meter"><span style={{ width: '70%' }} /></div>
          <p className="panel-note">Every point comes with a clear reason.</p>
        </div>
      </header>

      <section className="warning-strip" aria-label="Common scam warning signs">
        {WARNING_SIGNS.map(([icon, title, text]) => (
          <article className="warning-card" key={title}>
            <span className="warning-icon">{icon}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </section>

      <main>
        <section className="card" id="check">
          <h2>Check a job offer</h2>
          <p className="muted">Paste the message exactly as you received it. More detail gives a better analysis.</p>
          <div className="sample-row">
            <button type="button" className="ghost" onClick={() => setForm(SAMPLE_FAKE)}>
              Try a fake offer
            </button>
            <button type="button" className="ghost" onClick={() => setForm(SAMPLE_REAL)}>
              Try a genuine offer
            </button>
            <button type="button" className="ghost" onClick={handlePaste}>
              📋 Paste from clipboard
            </button>
          </div>

          <form onSubmit={handleCheck}>
            <label>
              Company name
              <input value={form.companyName} onChange={update('companyName')} placeholder="e.g. ABC Solutions" />
            </label>
            <label>
              Job message *
              <textarea
                rows="6"
                value={form.message}
                onChange={update('message')}
                placeholder="Paste the full WhatsApp / Telegram / email message here..."
              />
            </label>
            <p className="muted small">{form.message.length} characters (minimum 20)</p>
            <div className="grid-3">
              <label>
                Contact email
                <input value={form.contactEmail} onChange={update('contactEmail')} placeholder="hr@company.com" />
              </label>
              <label>
                Phone number
                <input value={form.contactPhone} onChange={update('contactPhone')} placeholder="9876543210" />
              </label>
              <label>
                Website link
                <input value={form.websiteUrl} onChange={update('websiteUrl')} placeholder="https://company.com" />
              </label>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            <div className="form-actions">
              <button type="button" className="ghost" onClick={handleClear}>Clear</button>
              <button className="primary" type="submit" disabled={loading}>
                {loading ? 'Analysing... (first check may take ~1 min while the backend wakes)' : '🛡️ Analyse Offer'}
              </button>
            </div>
          </form>

          {result && (
            <div className={`result ${result.riskLevel.toLowerCase()}`} aria-live="polite">
              <div className="score-row">
                <div className="score-circle">{result.riskScore}</div>
                <div>
                  <h3>{riskLabel}</h3>
                  <p>Scam risk score out of 100{result.demoMode ? ' (demo mode: backend offline)' : ''}</p>
                </div>
              </div>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${result.riskScore}%` }} />
              </div>
              <div className="risk-scale">
                <span>0–30 Low</span><span>31–60 Moderate</span><span>61–100 High</span>
              </div>
              <h4>Detected warning signs</h4>
              <ul>
                {result.reasons.map((reason) => (
                  <li key={reason}>⚠️ {reason}</li>
                ))}
              </ul>
              <p className="advice"><strong>Recommended next step:</strong> {result.advice}</p>
              <p className="disclaimer">
                JobShield provides automated risk indicators, not a guarantee of whether an
                offer is genuine or fraudulent. Always independently verify recruiters and employers.
              </p>
              <div className="form-actions">
                <button type="button" className="ghost" onClick={handleClear}>Analyse another offer</button>
                <button type="button" className="ghost" onClick={handleCopyResult}>
                  {copied ? 'Copied!' : 'Copy report'}
                </button>
                <button type="button" className="ghost" onClick={() => window.print()}>Print report</button>
              </div>
            </div>
          )}
        </section>

        <section className="card" id="how">
          <h2>How it works</h2>
          <div className="steps">
            <article><span>1</span><h3>📋 Paste the offer</h3><p>Copy the job or internship message and paste it into JobShield.</p></article>
            <article><span>2</span><h3>🔍 Analyse warning signs</h3><p>JobShield checks for suspicious patterns and common recruitment scam indicators.</p></article>
            <article><span>3</span><h3>✅ Decide with confidence</h3><p>Review the risk score and explanations before taking the next step.</p></article>
          </div>
        </section>

        <section className="card" id="search">
          <h2>Search reported scams</h2>
          <p className="muted">Help other job seekers stay informed by checking reported suspicious companies.</p>
          <form className="search-row" onSubmit={handleSearch}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="🔍 Search by company name..."
              aria-label="Search reported scams by company name"
            />
            <button className="primary" type="submit" disabled={searching}>
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>
          {searchError && <p className="error" role="alert">{searchError}</p>}
          {reports.length === 0 && !searchError ? (
            <p className="muted">No approved reports found. Reports appear here after admin approval.</p>
          ) : (
            <ul className="report-list">
              {reports.map((r) => (
                <li key={r.id}>
                  <strong>{r.companyName}</strong>
                  <span className="status-pill">Approved report</span>
                  {r.maskedPhone && <span> · {r.maskedPhone}</span>}
                  {r.maskedEmail && <span> · {r.maskedEmail}</span>}
                  {r.description && <p>{r.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card" id="report">
          <h2>Report a fake job</h2>
          <p className="muted">
            Your report will be reviewed before becoming publicly visible.
            Personal contact information is shown masked to protect privacy.
          </p>
          <form onSubmit={handleReport}>
            <div className="grid-3">
              <label>
                Company name *
                <input
                  required
                  value={report.companyName}
                  onChange={(e) => setReport({ ...report, companyName: e.target.value })}
                />
              </label>
              <label>
                Scammer email
                <input
                  value={report.contactEmail}
                  onChange={(e) => setReport({ ...report, contactEmail: e.target.value })}
                />
              </label>
              <label>
                Scammer phone
                <input
                  value={report.contactPhone}
                  onChange={(e) => setReport({ ...report, contactPhone: e.target.value })}
                />
              </label>
            </div>
            <label>
              What happened?
              <textarea
                rows="3"
                value={report.description}
                onChange={(e) => setReport({ ...report, description: e.target.value })}
                placeholder="e.g. Asked Rs 2,000 training fee on WhatsApp, then stopped replying."
              />
            </label>
            {reportMsg && <p className="info" role="status">{reportMsg}</p>}
            <button className="primary" type="submit">Submit report</button>
          </form>
        </section>

        <section className="card">
          <h2>Know the signs. Avoid the scams.</h2>
          <div className="education-grid">
            {EDUCATION.map(([icon, title, text]) => (
              <article className="education-card" key={title}>
                <span>{icon}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
          <div className="trust-row">
            <span>✓ Understandable explanations</span>
            <span>✓ Multiple scam indicators</span>
            <span>✓ Community reporting</span>
            <span>✓ Privacy-conscious design</span>
          </div>
        </section>

        <details className="card admin-card">
          <summary>Admin: approve a report</summary>
          <p className="muted">
            Only for the project admin. Enter the pending report ID and the secret
            admin key set in the backend environment.
          </p>
          <form onSubmit={handleApprove}>
            <div className="grid-3">
              <label>
                Report ID
                <input
                  required
                  inputMode="numeric"
                  value={admin.reportId}
                  onChange={(e) => setAdmin({ ...admin, reportId: e.target.value })}
                  placeholder="e.g. 4"
                />
              </label>
              <label>
                Admin key
                <input
                  required
                  type="password"
                  value={admin.adminKey}
                  onChange={(e) => setAdmin({ ...admin, adminKey: e.target.value })}
                  placeholder="Secret key"
                />
              </label>
            </div>
            {adminMsg && <p className="info">{adminMsg}</p>}
            <button className="primary" type="submit">Approve report</button>
          </form>
        </details>
      </main>

      <footer>
        <div className="footer-brand">🛡️ JobShield</div>
        <p>Helping students and job seekers verify offers before they trust them.</p>
        <nav aria-label="Footer navigation">
          <a href="#check">Check an Offer</a>
          <a href="#search">Search Scams</a>
          <a href="#report">Report a Scam</a>
          <a href="#how">How It Works</a>
          <a href="https://github.com/CodeRish11/jobshield" target="_blank" rel="noreferrer">GitHub</a>
        </nav>
        <p className="copyright">© 2026 JobShield. Built to make job searching safer.</p>
      </footer>
    </div>
  );
}
