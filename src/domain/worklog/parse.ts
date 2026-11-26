/**
 * Snelinvoer: "JAV · metadata dienstenpagina's aangepast · 25m".
 * Herkent afkorting of naam van de klant aan het begin en tijd aan het eind.
 */
export function parseQuickLog(input: string): { clientToken: string | null; description: string; minutes: number | null } {
  const parts = input.split(/\s+[·|]\s+|\s+[-–—]\s+/).map((p) => p.trim()).filter(Boolean);
  let minutes: number | null = null;
  const last = parts.at(-1) ?? "";
  const m = last.match(/^(?:(\d+(?:[.,]\d+)?)\s*(u|uur|h))?\s*(?:(\d+)\s*(m|min|minuten))?$/i);
  if (parts.length > 1 && m && (m[1] || m[3])) {
    minutes = Math.round((m[1] ? parseFloat(m[1].replace(",", ".")) * 60 : 0) + (m[3] ? parseInt(m[3], 10) : 0));
    parts.pop();
  }
  const clientToken = parts.length > 1 ? parts.shift()! : null;
  return { clientToken, description: parts.join(" · "), minutes };
}
