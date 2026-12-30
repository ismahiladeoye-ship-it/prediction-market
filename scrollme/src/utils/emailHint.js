// Spots a slip in a well-known email address (gmial.com) and suggests the
// right one. A mistyped address means the order confirmation never arrives.
const PROVIDERS = [
  'gmail.com',
  'googlemail.com',
  'hotmail.com',
  'hotmail.co.uk',
  'outlook.com',
  'live.com',
  'live.co.uk',
  'msn.com',
  'yahoo.com',
  'yahoo.co.uk',
  'icloud.com',
  'aol.com',
  'btinternet.com',
  'virginmedia.com',
];
// Real providers that happen to look like a slip in one above.
const ALSO_REAL = [
  'mail.com',
  'ymail.com',
  'email.com',
  'me.com',
  'mac.com',
  'gmx.com',
  'gmx.co.uk',
  'live.ie',
  'outlook.ie',
  'yahoo.ie',
  'yahoo.fr',
];

// How many single-letter slips (missing, extra, wrong or swapped) apart.
const slips = (a, b) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j += 1) d[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const wrong = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + wrong);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
};

// The corrected address, or null when nothing looks wrong.
export const suggestEmail = (email) => {
  const [, name, domain] = /^([^\s@]+)@([^\s@]+\.[^\s@]+)$/.exec(email.trim().toLowerCase()) || [];
  if (!domain || PROVIDERS.includes(domain) || ALSO_REAL.includes(domain)) return null;
  // Gmail and iCloud have no .co.uk addresses, though people often type one.
  const closest = ['gmail.co.uk', 'icloud.co.uk'].includes(domain)
    ? domain.replace('.co.uk', '.com')
    : PROVIDERS.find((p) => slips(domain, p) === 1);
  return closest ? `${name}@${closest}` : null;
};
