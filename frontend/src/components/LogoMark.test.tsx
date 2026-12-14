import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { LogoMark } from './LogoMark';

test('LogoMark: SVG en línea, decorativo por defecto y con la clase de cada variante', () => {
  const still = renderToStaticMarkup(<LogoMark />);
  assert.match(still, /^<svg/);
  assert.match(still, /aria-hidden="true"/);
  assert.doesNotMatch(still, /<image|\.png|\.gif/, 'sin imágenes ni fotogramas');
  assert.match(renderToStaticMarkup(<LogoMark variant="thinking" />), /logo-mark--thinking/);
  assert.match(renderToStaticMarkup(<LogoMark variant="resolve" />), /logo-mark--resolve/);
  const labelled = renderToStaticMarkup(<LogoMark title="Triaje Operativo" />);
  assert.match(labelled, /role="img"/);
  assert.match(labelled, /aria-label="Triaje Operativo"/);
});

test('index.html: la pantalla de carga vive dentro de #root (React la reemplaza) y respeta reducir movimiento', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.match(html, /<div id="root">\s*<div class="splash" role="status"/);
  assert.match(html, /prefers-reduced-motion:reduce/);
});
