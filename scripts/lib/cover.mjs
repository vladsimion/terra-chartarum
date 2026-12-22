/**
 * The placeholder cover of an essay that has no artwork yet, shared by
 * `npm run create-essay` and the editorial console.
 */
const escape = (text) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** Words in lines of at most `width` characters; a longer word has its own line. */
function wrap(text, width) {
  const lines = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const line = lines.at(-1);
    if (line !== undefined && line.length + 1 + word.length <= width)
      lines.push(`${lines.pop()} ${word}`);
    else lines.push(word);
  }
  return lines;
}

/** @param {string} title */
export function placeholderCover(title) {
  const lines = wrap(title, 28).map(
    (line, i) => `<tspan x="56" dy="${i === 0 ? 0 : 54}">${escape(line)}</tspan>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" role="img" aria-label="${escape(title)}">
  <rect width="800" height="500" fill="#0a0806"/>
  <g stroke="#d4b87a" stroke-width="1" fill="none" opacity="0.2">
    <polygon points="400,90 620,250 400,410 180,250"/>
  </g>
  <text x="58" y="80" fill="#c0ad88" font-family="monospace" font-size="16" letter-spacing="6">NATIVE ESSAY</text>
  <text x="56" y="250" fill="#e8dec5" font-family="Georgia, serif" font-size="46" font-weight="600">${lines.join('')}</text>
</svg>
`;
}
