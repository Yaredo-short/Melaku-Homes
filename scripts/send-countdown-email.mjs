const recipient = process.env.MELAKU_REMINDER_EMAIL;
const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM;
if (!recipient || !apiKey || !from) {
  throw new Error('Missing GitHub Actions secrets: MELAKU_REMINDER_EMAIL, RESEND_API_KEY, and RESEND_FROM.');
}

const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Addis_Ababa', year: 'numeric', month: '2-digit', day: '2-digit'
}).formatToParts(new Date());
const get = (type) => dateParts.find((part) => part.type === type)?.value;
const today = Date.UTC(Number(get('year')), Number(get('month')) - 1, Number(get('day')));
const start = Date.UTC(2026, 11, 22);
const finish = Date.UTC(2027, 0, 22);

if (today < start || today > finish) {
  console.log('Today is outside the Melaku Homes 31-day challenge; no email sent.');
  process.exit(0);
}

const daysLeft = Math.round((finish - today) / 86400000);
const subject = daysLeft === 0
  ? 'Melaku Homes – Day 0: Your challenge is complete'
  : `Melaku Homes – ${daysLeft} days remaining`;
const message = daysLeft === 0
  ? 'Your 31-day Melaku Homes challenge has reached Day 0. Review your progress and celebrate the work completed.'
  : `You have ${daysLeft} days remaining in your Melaku Homes challenge. Keep making steady progress.`;

const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#20382e"><p style="letter-spacing:2px;color:#8d704b;font-size:12px">MELAKU HOMES · DAILY COUNTDOWN</p><h1>Good morning, Mr. Melaku.</h1><p style="font-size:18px;line-height:1.5">${message}</p><div style="background:#20382e;color:#fff;padding:24px;text-align:center"><div style="font-size:56px;font-weight:bold">${daysLeft}</div><div style="letter-spacing:2px">DAYS REMAINING</div></div><p>Challenge period: December 22, 2026 – January 22, 2027.</p><p><a href="https://melaku-homes.onrender.com" style="color:#8d704b">Open Melaku Homes</a></p></div>`;

const response = await fetch('https://api.resend.com/emails', {
  method: 'POST',
  headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ from, to: [recipient], subject, html, text: `Good morning, Mr. Melaku. ${message} Open Melaku Homes: https://melaku-homes.onrender.com` })
});
const result = await response.json().catch(() => ({}));
if (!response.ok) throw new Error(`Resend email failed (${response.status}): ${JSON.stringify(result)}`);
console.log(`Countdown email sent for Day ${daysLeft}. Email ID: ${result.id ?? 'accepted'}`);
