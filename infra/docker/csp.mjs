/**
 * Escreve a política de segurança de conteúdo (CSP) para o Caddy. Os scripts em linha da página (o do tema, que tem de
 * correr antes da primeira pintura) são autorizados um a um, pelo seu resumo criptográfico.
 * Uso: node infra/docker/csp.mjs <index.html>
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const [file] = process.argv.slice(2);
if (file === undefined) throw new Error('Usage: node csp.mjs <index.html>');
const html = readFileSync(file, 'utf8');
const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  ([, code]) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`,
);

const policy = [
  "default-src 'self'",
  ["script-src 'self'", ...hashes].join(' '),
  "style-src 'self'",
  // O MapLibre usa imagens e tipos de letra embebidos, e um worker.
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
console.log(`header Content-Security-Policy "${policy}"`);
