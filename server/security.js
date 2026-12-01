const postSvgPrefix = 'data:image/svg+xml;charset=utf-8,';
const allowedSvgTags = new Set(['svg', 'defs', 'lineargradient', 'stop', 'rect', 'circle', 'text']);
const allowedSvgAttributes = new Set([
  'xmlns', 'width', 'height', 'viewBox', 'id', 'x1', 'y1', 'x2', 'y2',
  'offset', 'stop-color', 'cx', 'cy', 'r', 'fill', 'x', 'y',
  'font-family', 'font-size', 'text-anchor', 'dominant-baseline', 'font-weight'
]);

function chatParticipantFilter(user) {
  if (user.role !== 'Jugador') return {};
  if (!user.playerId) return { _id: { $exists: false } };
  return { $or: [{ playerA: user.playerId }, { playerB: user.playerId }] };
}

function isChatParticipant(chat, user) {
  return user.role !== 'Jugador' || Boolean(
    user.playerId && (chat.playerA === user.playerId || chat.playerB === user.playerId)
  );
}

function isValidPostImage(image) {
  if (typeof image !== 'string' || image.length > 512 * 1024 || !image.startsWith(postSvgPrefix)) return false;

  let svg;
  try {
    svg = decodeURIComponent(image.slice(postSvgPrefix.length));
  } catch {
    return false;
  }
  if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>')) return false;

  const tagPattern = /<\/?([a-z][a-z0-9:-]*)\b[^>]*>/gi;
  const matches = [...svg.matchAll(tagPattern)];
  if (!matches.length) return false;

  const stack = [];
  for (const match of matches) {
    const tag = match[1].toLowerCase();
    const rawTag = match[0];
    if (!allowedSvgTags.has(tag) || /\bon[a-z][\w:-]*\s*=|\b(?:href|style)\s*=|url\s*\(\s*(?!#)|javascript:|<!/i.test(rawTag)) {
      return false;
    }

    const closing = rawTag.startsWith('</');
    if (closing) {
      if (rawTag !== `</${match[1]}>` || stack.pop() !== tag) return false;
      continue;
    }

    const selfClosing = rawTag.endsWith('/>');
    const attributeText = rawTag.slice(match[1].length + 1, selfClosing ? -2 : -1);
    const attributePattern = /\s+([a-z][a-z0-9:-]*)="[^"]*"/gi;
    let consumedAttributes = '';
    for (const attribute of attributeText.matchAll(attributePattern)) {
      if (!allowedSvgAttributes.has(attribute[1])) return false;
      consumedAttributes += attribute[0];
    }
    if (attributeText.trim() !== consumedAttributes.trim()) return false;
    if (!selfClosing) stack.push(tag);
  }

  return stack.length === 0 && !/[<>]/.test(svg.replace(tagPattern, ''));
}

module.exports = { chatParticipantFilter, isChatParticipant, isValidPostImage };
