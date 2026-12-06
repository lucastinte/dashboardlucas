// ── Datos para publicar en Mercado Libre ──────────────────────────────────
// Se arma una fila por producto publicado en la tienda, lista para pegar en la
// planilla de carga masiva de ML (título, precio con margen, stock, etc.).

import type { Item } from '../types';
import { normalizeText } from './storeFields';

export const ML_TITLE_MAX = 60;

export interface MlRow {
    key: string;
    titulo: string;
    precioTienda: number;
    precioMl: number;
    stock: number;
    condicion: 'Nuevo' | 'Usado';
    descripcion: string;
    fotos: string[];
}

const EMOJI_RE = /\p{Extended_Pictographic}|\p{Emoji_Modifier}|\u{FE0F}|\u{200D}|\u{20E3}/gu;

/** Sin emojis ni espacios dobles */
export const sinEmojis = (s: string) => s.replace(EMOJI_RE, '').replace(/[ \t]+/g, ' ').trim();

/** Título para ML: sin emojis y hasta 60 caracteres, cortando en una palabra */
export function mlTitulo(s: string): string {
    const t = sinEmojis(s);
    if (t.length <= ML_TITLE_MAX) return t;
    const cut = t.slice(0, ML_TITLE_MAX + 1);
    const lastSpace = cut.lastIndexOf(' ');
    return (lastSpace > 30 ? cut.slice(0, lastSpace) : t.slice(0, ML_TITLE_MAX)).trim();
}

/** Descripción para ML: texto plano, sin negritas, emojis ni datos de contacto
 *  (ML pausa publicaciones con WhatsApp, teléfonos o links). */
export function mlDescripcion(desc: string): string {
    return (desc || '')
        .split('\n')
        .map(l => sinEmojis(l.replace(/\*\*/g, '').replace(/\*/g, '')))
        .filter(l => l && !/(contacto|whats\s*app|wsp|mensaje directo|tel[eé]fono|https?:\/\/|www\.|@\w)/i.test(l))
        .join('\n');
}

/** Precio de la tienda + margen, redondeado hacia arriba a la centena */
export const mlPrecio = (precio: number, margenPct: number) =>
    // en enteros para que 55000 + 10% dé 60500 y no 60600 por decimales
    precio > 0 ? Math.ceil(Math.round(precio * (100 + (margenPct || 0))) / 10000) * 100 : 0;

/** Una fila por producto publicado (los lotes del mismo producto se suman). */
export function mlRows(items: Item[], margenPct: number): MlRow[] {
    const groups = new Map<string, Item[]>();
    for (const it of items) {
        if (it.status !== 'in_stock' || !it.publicInStore || it.itemType === 'personal') continue;
        const cond = it.condition === 'nuevo' ? 'nuevo' : 'usado';
        const key = `${normalizeText(it.productName || '')}|${cond}`;
        groups.set(key, [...(groups.get(key) || []), it]);
    }
    const rows: MlRow[] = [];
    for (const [key, lots] of groups) {
        const rep = lots.find(l => l.description || l.storeTitle || l.storeImages?.length) || lots[0];
        const precioTienda = Math.max(...lots.map(l => Number(l.salePrice) || Number(l.estimatedSalePrice) || 0));
        const base = rep.storeTitle?.trim() || rep.productName;
        const variante = rep.storeVariantName?.trim();
        const titulo = mlTitulo(variante && !normalizeText(base).includes(normalizeText(variante)) ? `${base} ${variante}` : base);
        const fotos = Array.from(new Set([...(rep.storeImages || []), rep.imageUrl || '', ...lots.map(l => l.imageUrl || '')].filter(Boolean)));
        rows.push({
            key,
            titulo,
            precioTienda,
            precioMl: mlPrecio(precioTienda, margenPct),
            stock: lots.reduce((a, l) => a + (l.quantity || 0), 0),
            condicion: rep.condition === 'nuevo' ? 'Nuevo' : 'Usado',
            descripcion: mlDescripcion(rep.description || ''),
            fotos,
        });
    }
    return rows.sort((a, b) => a.titulo.localeCompare(b.titulo, 'es'));
}

/** Celda para pegar en Excel/Sheets: entre comillas si tiene saltos de línea o tabs */
export const celda = (v: string | number) => {
    const s = String(v ?? '');
    return /[\t\n"]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
