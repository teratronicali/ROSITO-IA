// Genera los iconos PWA (isotipo de casita rojo/azul) en public/icons/.
// Uso: npm run icons
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "icons");

const defs = `
  <defs>
    <linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B82F6"/><stop offset="1" stop-color="#1E3A8A"/></linearGradient>
    <linearGradient id="r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6470"/><stop offset="1" stop-color="#D92B3A"/></linearGradient>
  </defs>`;

const house = `
  <path d="M22 9 8.5 20.4c-.9.8-.4 2.2.8 2.2H12v10.2c0 1.2 1 2.2 2.2 2.2H22z" fill="#FFFFFF"/>
  <path d="M22 9l13.5 11.4c.9.8.4 2.2-.8 2.2H32v10.2c0 1.2-1 2.2-2.2 2.2H22z" fill="url(#r)"/>
  <rect x="18.4" y="24.5" width="7.2" height="10.5" rx="3.6" fill="#1E3A8A"/>`;

// Icono normal: esquinas redondeadas.
const normal = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">${defs}<rect width="44" height="44" rx="14" fill="url(#b)"/>${house}</svg>`;
// Maskable / apple: fondo a sangre; la casita dentro de la zona segura (~62 %).
const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44">${defs}<rect width="44" height="44" fill="url(#b)"/><g transform="translate(8.36 8.36) scale(.62)">${house}</g></svg>`;

const render = (svg, size, file) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toFile(join(out, file));

await mkdir(out, { recursive: true });
await render(normal, 192, "icon-192.png");
await render(normal, 512, "icon-512.png");
await render(full, 512, "maskable-512.png");
await render(full, 180, "apple-touch-icon.png");
await writeFile(join(out, "icon.svg"), normal);
console.log("Iconos generados en public/icons/");
