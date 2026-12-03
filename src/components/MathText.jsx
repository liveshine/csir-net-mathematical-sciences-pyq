import React from 'react';
import katex from 'katex';

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderSegments(input) {
  const text = String(input ?? '');
  const pattern = /(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|\$\$[\s\S]*?\$\$)/g;
  const pieces = text.split(pattern).filter((part) => part !== '');
  return pieces.map((part, index) => {
    const inline = part.startsWith('\\(') && part.endsWith('\\)');
    const display = (part.startsWith('\\[') && part.endsWith('\\]')) || (part.startsWith('$$') && part.endsWith('$$'));
    if (!inline && !display) {
      return <React.Fragment key={index}>{part.split('\n').map((line, lineIndex) => <React.Fragment key={lineIndex}>{lineIndex > 0 && <br />}{line}</React.Fragment>)}</React.Fragment>;
    }
    const math = inline ? part.slice(2, -2) : part.startsWith('$$') ? part.slice(2, -2) : part.slice(2, -2);
    const html = katex.renderToString(math, { displayMode: display, throwOnError: false, strict: 'ignore', trust: false });
    return <span key={index} className={display ? 'math-display' : 'math-inline'} dangerouslySetInnerHTML={{ __html: html }} />;
  });
}

export default function MathText({ children, className = '' }) {
  return <div className={`math-text ${className}`.trim()}>{renderSegments(children)}</div>;
}
