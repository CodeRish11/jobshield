// Demo-mode scoring used only when the Spring Boot backend is not reachable
// (for example, when only the frontend is deployed for a quick demo).
// The real scoring logic lives in backend ScoringService.java with the
// same weights, so results match.

const RULES = [
  { points: 35, words: ['training fee', 'registration fee', 'security deposit', 'joining fee', 'processing fee', 'pay first', 'send money'],
    reason: 'Asks for money (fee/deposit). Genuine companies do not charge candidates for a job. (+35)' },
  { points: 30, words: ['otp', 'bank account', 'account number', 'ifsc', 'aadhaar', 'aadhar', 'atm pin', 'cvv'],
    reason: 'Asks for OTP/bank/Aadhaar details. Never share these for a job offer. (+30)' },
  { points: 15, words: ['guaranteed job', '100% job', 'no interview', 'direct joining', 'without interview'],
    reason: 'Promises guaranteed job / no interview. Real hiring always has a selection process. (+15)' },
  { points: 10, words: ['today only', 'limited seats', 'hurry', 'pay now', 'last chance', 'offer expires'],
    reason: 'Creates urgency/pressure to decide or pay quickly. (+10)' },
];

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
