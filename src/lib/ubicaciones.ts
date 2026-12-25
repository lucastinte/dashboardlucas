/**
 * Ubicaciones del negocio. Por ahora son solo estas dos: cualquier otra forma
 * de escribirlas ("Jujuy", "San Salvador", "S.S. de Jujuy", "abra pampa ", el
 * barrio de cada sede…) se unifica en el nombre de esta lista. Para sumar una
 * sede nueva, agregala acá y en `ubicacionCanonica`.
 */
export const UBICACIONES_FIJAS = ['Abra Pampa', 'San Salvador de Jujuy'] as const;

const norm = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Nombre oficial de una ubicación escrita de cualquier forma (o el texto tal cual si no es ninguna). */
export function ubicacionCanonica(name?: string | null): string {
    const raw = (name || '').trim();
    if (!raw) return '';
    const n = norm(raw);
    if (/\babra\b|\b23 de agosto\b/.test(n)) return 'Abra Pampa';
    if (/san salvador|jujuy|coronel arias|\bs s\b|\bssj\b/.test(n)) return 'San Salvador de Jujuy';
    return raw;
}
