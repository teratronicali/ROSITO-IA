# ROSITO-IA

Centro de control del hogar: comidas de las mascotas, aseo, mercado, finanzas, calendario y más,
sincronizado entre tablet, celular y computador.

## Stack

Next.js 15 (App Router) · TypeScript estricto · Tailwind CSS v4 · Supabase (Auth, Postgres, Realtime) ·
lucide-react · motion · date-fns · zod

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # completa con la URL y la clave pública (anon) de tu proyecto Supabase
npm run dev
```

Variables de entorno (solo claves públicas; nunca pongas la `service_role` en el cliente ni en el repo):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## Scripts

- `npm run dev` · `npm run build` · `npm start`
- `npm run typecheck` — verificación de tipos
- `npm run icons` — regenera los iconos PWA en `public/icons/`

## Notas

- Zona horaria de la app: `America/Bogota`. Moneda: COP.
- Acceso: la primera cuenta confirmada queda como administradora; las demás deben estar autorizadas
  por el administrador (correo de acceso) antes de poder entrar.
- Las migraciones de la base están en `supabase/migrations/`.
