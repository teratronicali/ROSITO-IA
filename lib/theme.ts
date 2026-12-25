export type ThemeMode = "light" | "dark" | "auto";
export const THEME_KEY = "rosito-theme";

/**
 * Script que corre en <head> antes de pintar: aplica la clase `dark` sin parpadeo.
 * "auto" = noche de 8:00 p. m. a 6:00 a. m. en America/Bogota (UTC−5 fijo).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('${THEME_KEY}');if(m!=='light'&&m!=='dark')m='auto';var d=m==='dark';if(m==='auto'){var h=new Date(Date.now()-5*3600000).getUTCHours();d=h>=20||h<6;}var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export function resolveDark(mode: ThemeMode, now: Date = new Date()): boolean {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  const h = new Date(now.getTime() - 5 * 3_600_000).getUTCHours();
  return h >= 20 || h < 6;
}
