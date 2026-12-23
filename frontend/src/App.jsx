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

export default function App() {
  // useState stores values that change on screen. When state changes,
  // React re-renders only the affected part of the page.
  const [form, setForm] = useState(EMPTY);
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [report, setReport] = useState({ companyName: '', contactEmail: '', contactPhone: '', description: '' });
  const [reportMsg, setReportMsg] = useState('');

  const [query, setQuery] = useState('');
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState(null);
  const [admin, setAdmin] = useState({ reportId: '', adminKey: '' });
  const [adminMsg, setAdminMsg] = useState('');

  // useEffect runs once when the page loads: fetch stats + approved reports.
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
      // Backend not running: use demo-mode scoring so the site still works.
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
      setReportMsg('Report submitted. It will appear publicly after admin approval.');
      setReport({ companyName: '', contactEmail: '', contactPhone: '', description: '' });
    } catch (err) {
      setReportMsg(err.response?.data?.error || 'Could not submit report. Is the backend running?');
    }
  }

  async function handleSearch(event) {
    event.preventDefault();
    try {
      const res = await searchReports(query);
      setReports(res.data);
    } catch {
      setReports([]);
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

  return (
    <div className="page">
      <header className="hero">
        <div className="logo">🛡️ JobShield</div>
        <h1>Is this job offer real, or a scam?</h1>
        <p>
          Paste any job or internship message from WhatsApp, Telegram or email.
          JobShield checks scam red flags and gives a risk score with clear reasons —
          before you pay money or share documents.
        </p>
        {stats && (
          <div className="stats">
            <span><strong>{stats.totalChecks}</strong> offers checked</span>
            <span><strong>{stats.highRiskChecks}</strong> high-risk found</span>
            <span><strong>{stats.approvedReports}</strong> scams reported</span>
          </div>
        )}
      </header>

      <main>
        <section className="card">
          <h2>Check a job offer</h2>
          <div className="sample-row">
            <button type="button" className="ghost" onClick={() => setForm(SAMPLE_FAKE)}>
              Try a fake offer
            </button>
            <button type="button" className="ghost" onClick={() => setForm(SAMPLE_REAL)}>
              Try a genuine offer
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
            <p className="muted">{form.message.length} characters (minimum 20)</p>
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
            {error && <p className="error">{error}</p>}
            <button type="button" className="ghost" onClick={handleClear}>
  Clear
</button>
            <button className="primary" type="submit" disabled={loading}>
              {loading ? 'Checking... (first check may take ~1 min while the backend wakes)' : 'Check scam risk'}
            </button>
          </form>

          {result && (
            <div className={`result ${result.riskLevel.toLowerCase()}`}>
              <div className="score-row">
                <div className="score-circle">{result.riskScore}</div>
                <div>
                  <h3>{result.riskLevel} RISK</h3>
                  <p>Scam risk score out of 100{result.demoMode ? ' (demo mode: backend offline)' : ''}</p>
                </div>
              </div>
              <div className="bar">
                <div className="bar-fill" style={{ width: `${result.riskScore}%` }} />
              </div>
              <h4>Why this score?</h4>
              <ul>
                {result.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
              <p className="advice"><strong>Advice:</strong> {result.advice}</p>
              <p className="disclaimer">
                This score is a risk indicator, not final proof. Always verify the job on the
                official company website.
              </p>
              <button type="button" className="ghost" onClick={handleCopyResult}>
  {copied ? 'Copied!' : 'Copy result'}
</button>
            </div>
          )}
        </section>

        <section className="card">
          <h2>Search reported scams</h2>
          <form className="search-row" onSubmit={handleSearch}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by company name..."
            />
            <button className="primary" type="submit">Search</button>
          </form>
          {reports.length === 0 ? (
            <p className="muted">No approved reports found. Reports appear here after admin approval.</p>
          ) : (
            <ul className="report-list">
              {reports.map((r) => (
                <li key={r.id}>
                  <strong>{r.companyName}</strong>
                  {r.maskedPhone && <span> · {r.maskedPhone}</span>}
                  {r.maskedEmail && <span> · {r.maskedEmail}</span>}
                  {r.description && <p>{r.description}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Report a fake job</h2>
          <p className="muted">
            Help other students. Your report is reviewed by admin before it becomes public,
            and phone/email are shown masked.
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
            {reportMsg && <p className="info">{reportMsg}</p>}
            <button className="primary" type="submit">Submit report</button>
          </form>
        </section>

        <section className="card">
          <h2>Admin: approve a report</h2>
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
        </section>

        <section className="card">
          <h2>5 golden rules</h2>
          <ol className="rules">
            <li>Never pay money for a job — no training fee, no security deposit.</li>
            <li>Never share OTP, bank details, Aadhaar or PAN for an offer.</li>
            <li>Check the email domain: <code>hr@company.com</code> is fine, <code>hr.company@gmail.com</code> is a red flag.</li>
            <li>Verify the job on the official company careers page.</li>
            <li>"Guaranteed job, no interview" almost always means scam.</li>
          </ol>
        </section>
      </main>

      <footer>
        JobShield — built with React, Spring Boot and MySQL. A student safety project.
      </footer>
    </div>
  );
}
