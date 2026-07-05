function mdEscapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function mdInline(escapedLine) {
  let out = escapedLine;

  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, url) => {
    const safeUrl = /^(https?:\/\/|\/|#)/i.test(url) ? url : '#';
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  });

  return out;
}

function renderMarkdown(raw) {
  if (!raw || !raw.trim()) {
    return '<p class="md-empty">Rien à prévisualiser pour le moment.</p>';
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const htmlParts = [];
  let listBuffer = [];
  let paragraphBuffer = [];

  function flushParagraph() {
    if (paragraphBuffer.length) {
      htmlParts.push(`<p>${mdInline(paragraphBuffer.join(' '))}</p>`);
      paragraphBuffer = [];
    }
  }
  function flushList() {
    if (listBuffer.length) {
      htmlParts.push(`<ul>${listBuffer.map(item => `<li>${mdInline(item)}</li>`).join('')}</ul>`);
      listBuffer = [];
    }
  }

  for (const rawLine of lines) {
    const line = mdEscapeHtml(rawLine);
    const trimmed = line.trim();

    if (trimmed === '') {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = headingMatch[1].length + 3;
      htmlParts.push(`<h${level}>${mdInline(headingMatch[2])}</h${level}>`);
      continue;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (listMatch) {
      flushParagraph();
      listBuffer.push(listMatch[1]);
      continue;
    }

    flushList();
    paragraphBuffer.push(trimmed);
  }

  flushParagraph();
  flushList();

  return htmlParts.join('');
}
