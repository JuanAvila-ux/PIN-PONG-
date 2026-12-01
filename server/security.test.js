const test = require('node:test');
const assert = require('node:assert/strict');
const { chatParticipantFilter, isChatParticipant, isValidPostImage } = require('./security');

test('player chat access is restricted to their participant IDs', () => {
  const user = { role: 'Jugador', playerId: 'PP-1001' };
  assert.deepEqual(chatParticipantFilter(user), {
    $or: [{ playerA: 'PP-1001' }, { playerB: 'PP-1001' }]
  });
  assert.equal(isChatParticipant({ playerA: 'PP-1001', playerB: 'PP-1002' }, user), true);
  assert.equal(isChatParticipant({ playerA: 'PP-1003', playerB: 'PP-1002' }, user), false);
});

test('players without a linked profile cannot access chats', () => {
  const user = { role: 'Jugador', playerId: null };
  assert.deepEqual(chatParticipantFilter(user), { _id: { $exists: false } });
  assert.equal(isChatParticipant({ playerA: 'PP-1001', playerB: 'PP-1002' }, user), false);
});

test('post images accept generated safe SVG data images only', () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
    <defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#1b3a4b"/><stop offset="100%" stop-color="#0f2027"/></linearGradient></defs>
    <rect width="600" height="600" fill="url(#bg)"/>
    <circle cx="300" cy="300" r="180" fill="rgba(255,255,255,0.08)"/>
    <text x="300" y="290" font-family="'Space Grotesk',sans-serif" font-size="110" text-anchor="middle" dominant-baseline="middle">🏆</text>
    <text x="300" y="440" font-family="'Space Grotesk',sans-serif" font-size="26" font-weight="700" fill="#ffffff" text-anchor="middle">Gran Final</text>
    <text x="300" y="480" font-family="'DM Sans',sans-serif" font-size="16" fill="rgba(255,255,255,0.7)" text-anchor="middle">Club Center · Oficial</text>
  </svg>`;
  const image = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  assert.equal(isValidPostImage(image), true);
  assert.equal(isValidPostImage('javascript:alert(1)'), false);
  assert.equal(isValidPostImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg onload="alert(1)"></svg>')}`), false);
  assert.equal(isValidPostImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg><script>alert(1)</script></svg>')}`), false);
  assert.equal(isValidPostImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg><image href="https://example.test/x"></image></svg>')}`), false);
  assert.equal(isValidPostImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg><rect fill="url(https://example.test/x)"/></svg>')}`), false);
  assert.equal(isValidPostImage(`data:image/svg+xml;charset=utf-8,${'%'.repeat(513 * 1024)}`), false);
});
