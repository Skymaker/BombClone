/* Utilidades sin dependencias. */
/* Módulo puro: sin DOM ni Three.js (se prueba con node --test). */
export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function collectAssetIds(obj, out = new Set()) {
  if (typeof obj === 'string') { if (obj.startsWith('asset_')) out.add(obj); }
  else if (obj && typeof obj === 'object') for (const v of Object.values(obj)) collectAssetIds(v, out);
  return out;
}
export const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'model/gltf-binary': 'glb' };
export const slug = s => (s || 'nivel').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nivel';
