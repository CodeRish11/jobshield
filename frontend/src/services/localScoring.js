// Demo-mode scoring used only when the Spring Boot backend is not reachable
// (for example, when only the frontend is deployed for a quick demo).
// The real scoring logic lives in backend ScoringService.java with the
// same weights, so results match.

const RULES = [
  { points: 35, words: ['training fee', 'registration fee', 'security deposit', 'joining fee', 'processing fee', 'pay first', 'send money', 'refundable amount', 'caution money', 'laptop charge', 'id card charge'],
    reason: 'Asks for money (fee/deposit). Genuine companies do not charge candidates for a job. (+35)' },
  { points: 30, words: ['otp', 'bank account', 'account number', 'ifsc', 'aadhaar', 'aadhar', 'atm pin', 'cvv', 'verification code', 'one time password', 'one-time password', 'screen sharing', 'anydesk', 'teamviewer'],
    reason: 'Asks for OTP/bank/Aadhaar details. Never share these for a job offer. (+30)' },
  { points: 15, words: ['guaranteed job', '100% job', 'no interview', 'direct joining', 'without interview'],
    reason: 'Promises guaranteed job / no interview. Real hiring always has a selection process. (+15)' },
  { points: 10, words: ['today only', 'limited seats', 'hurry', 'pay now', 'last chance', 'offer expires'],
    reason: 'Creates urgency/pressure to decide or pay quickly. (+10)' },
];

const PERSONAL_EMAIL_DOMAINS = ['gmail.com', 'yahoo.com', 'yahoo.in', 'hotmail.com', 'outlook.com', 'rediffmail.com'];
const SHORTENER_DOMAINS = ['bit.ly', 'tinyurl.com', 't.co', 'cutt.ly', 'rb.gy', 'shorturl.at', 'is.gd', 'buff.ly'];

function emailDomain(form, text) {
  let email = (form.contactEmail || '').toLowerCase();
  if (!email.includes('@')) {
    const match = text.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/);
    if (!match) return null;
    email = match[0];
  }
  return email.trim().split('@').pop().replace(/[^a-z0-9.-].*$/, '');
}

function websiteHost(websiteUrl) {
  if (!websiteUrl) return null;
  let host = websiteUrl.trim().toLowerCase().replace(/^https?:\/\//, '').split(/[/?#]/)[0];
  if (host.startsWith('www.')) host = host.slice(4);
  return host || null;
}

export function localScore(form) {
  const text = (form.message || '').toLowerCase();
  let score = 0;
  const reasons = [];

  for (const rule of RULES) {
    if (rule.words.some((w) => text.includes(w))) {
      score += rule.points;
      reasons.push(rule.reason);
    }
  }

  const emailText = `${text} ${(form.contactEmail || '').toLowerCase()}`;
  if (/@(gmail|yahoo|hotmail|outlook|rediffmail)\./.test(emailText)) {
    score += 20;
    reasons.push('Contact email is a personal email (Gmail/Yahoo), not an official company domain. (+20)');
  }

  const domain = emailDomain(form, text);
  const host = websiteHost(form.websiteUrl);
  if (domain && host && !PERSONAL_EMAIL_DOMAINS.includes(domain)
      && !(domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`))) {
    score += 20;
    reasons.push('Email domain does not match the company website domain. Verify on the official website. (+20)');
  }

  const combined = `${text} ${(form.websiteUrl || '').toLowerCase()}`;
  if (SHORTENER_DOMAINS.some((d) => combined.includes(d)) || /https?:\/\/\d+\.\d+\.\d+\.\d+/.test(combined)) {
    score += 15;
    reasons.push('Message contains a shortened or IP-address link that hides the real website. (+15)');
  }

  if (/[a-z0-9._-]{2,}@(paytm|ybl|okhdfcbank|okicici|oksbi|okaxis|phonepe|upi)\b/.test(text)) {
    score += 20;
    reasons.push('Payment is asked on a personal UPI ID. Genuine companies do not collect job fees like this. (+20)');
  }

  const salary = text.match(/(?:rs\.?|₹|inr)\s?([0-9,]+)/);
  if (salary && Number(salary[1].replaceAll(',', '')) >= 100000) {
    score += 15;
    reasons.push('Salary looks too high for a fresher/intern role. (+15)');
  }

  if (text.includes('whatsapp') && !form.websiteUrl) {
    score += 10;
    reasons.push('Contact is only on WhatsApp and no official website is given. (+10)');
  }
  if (text.includes('telegram') && !form.websiteUrl) {
    score += 10;
    reasons.push('Contact is only on Telegram and no official website is given. (+10)');
  }
  if (!form.companyName) {
    score += 5;
    reasons.push('Company name is not clearly mentioned. (+5)');
  }

  score = Math.min(score, 100);
  const riskLevel = score >= 61 ? 'HIGH' : score >= 31 ? 'MEDIUM' : 'LOW';
  if (reasons.length === 0) reasons.push('No common scam red flags were found in this message.');

  const advice = riskLevel === 'HIGH'
    ? 'Do not pay anything and do not share OTP/Aadhaar/bank details. Verify only on the official company website.'
    : riskLevel === 'MEDIUM'
      ? 'Be careful. Verify the company website and official email domain before sharing documents or money.'
      : 'No major red flags found, but still verify the posting on the official company website.';

  return { riskScore: score, riskLevel, reasons, advice, demoMode: true };
}