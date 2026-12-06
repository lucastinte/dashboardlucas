import { useMemo, useState } from 'react';
import { Check, ClipboardPaste, X } from 'lucide-react';
import type { Item } from '../types';
import { celda, ML_TITLE_MAX, mlRows, type MlRow } from '../lib/mercadolibre';
import { money } from '../lib/format';

const MARGEN_KEY = 'ml_margen_pct';

const leerMargen = () => {
    try {
        const raw = localStorage.getItem(MARGEN_KEY);
        const v = Number(raw);
        return raw !== null && raw !== '' && Number.isFinite(v) && v >= 0 ? v : 25;
    } catch {
        return 25;
    }
};

type Col = { id: string; label: string; value: (r: MlRow) => string | number };

const COLS: Col[] = [
    { id: 'titulo', label: 'Títulos', value: r => r.titulo },
    { id: 'precio', label: 'Precios ML', value: r => r.precioMl },
    { id: 'stock', label: 'Stock', value: r => r.stock },
    { id: 'condicion', label: 'Condición', value: r => r.condicion },
    { id: 'descripcion', label: 'Descripciones', value: r => r.descripcion },
    { id: 'fotos', label: 'Links de fotos', value: r => r.fotos.join(', ') },
];

/* Datos para la planilla de carga masiva de Mercado Libre: una fila por
   producto publicado en la tienda, con el precio + margen. */
export default function MercadoLibreModal({ items, onClose }: { items: Item[]; onClose: () => void }) {
    const [margen, setMargen] = useState<number>(leerMargen);
    const [copied, setCopied] = useState<string | null>(null);
    const rows = useMemo(() => mlRows(items, margen), [items, margen]);

    const changeMargen = (v: number) => {
        const n = Math.max(0, Math.min(500, Math.round(v || 0)));
        setMargen(n);
        try { localStorage.setItem(MARGEN_KEY, String(n)); } catch { /* sin almacenamiento: queda en pantalla */ }
    };

    const copy = (id: string, text: string) =>
        navigator.clipboard.writeText(text).then(() => {
            setCopied(id);
            setTimeout(() => setCopied(c => (c === id ? null : c)), 2000);
        });

    const copyCol = (c: Col) => copy(`col-${c.id}`, rows.map(r => celda(c.value(r))).join('\n'));
    const copyAll = () => copy('all', [COLS.map(c => c.label).join('\t'), ...rows.map(r => COLS.map(c => celda(c.value(r))).join('\t'))].join('\n'));

    const btn = 'inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold whitespace-nowrap transition-all active:scale-95';
    const label = (id: string, children: React.ReactNode) => (
        copied === id ? <><Check className="w-3.5 h-3.5" /> Copiado</> : children
    );

    return (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col ring-1 ring-black/5">
                <div className="p-4 sm:p-5 border-b border-gray-100 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-yellow-300 text-[13px] flex items-center justify-center shrink-0">ML</span>
                            Mercado Libre
                        </h2>
                        <p className="text-xs text-gray-500 mt-1">
                            {rows.length} producto{rows.length !== 1 ? 's' : ''} publicado{rows.length !== 1 ? 's' : ''} en tu tienda. Copiá cada columna y pegala en la planilla de carga masiva de ML.
                        </p>
                    </div>
                    <button type="button" onClick={onClose} aria-label="Cerrar" className="h-9 w-9 shrink-0 rounded-full border border-gray-200 text-gray-500 hover:bg-gray-100 flex items-center justify-center">
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="p-4 sm:px-5 border-b border-gray-100 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                            Margen sobre el precio de la tienda
                            <span className="relative">
                                <input
                                    type="number"
                                    inputMode="numeric"
                                    min={0}
                                    max={500}
                                    value={margen}
                                    onChange={e => changeMargen(Number(e.target.value))}
                                    className="w-20 h-9 pl-3 pr-7 rounded-lg border border-gray-200 bg-gray-50 text-sm font-bold text-gray-900 outline-none focus:border-yellow-400 focus:ring-2 focus:ring-yellow-100"
                                />
                                <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-400">%</span>
                            </span>
                        </label>
                        <div className="flex gap-1.5">
                            {[15, 25, 35].map(v => (
                                <button key={v} type="button" onClick={() => changeMargen(v)} className={`${btn} ${margen === v ? 'border-yellow-400 bg-yellow-50 text-yellow-800' : 'border-gray-200 text-gray-600 hover:bg-gray-100'}`}>{v}%</button>
                            ))}
                        </div>
                        <p className="text-[11px] text-gray-400 w-full sm:w-auto">Se redondea hacia arriba a la centena. Ej: {money(50000)} → {money(Math.ceil(Math.round(50000 * (100 + margen)) / 10000) * 100)}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {COLS.map(c => (
                            <button key={c.id} type="button" onClick={() => copyCol(c)} disabled={!rows.length} className={`${btn} ${copied === `col-${c.id}` ? 'border-emerald-300 text-emerald-600' : 'border-gray-200 text-gray-700 hover:bg-gray-100'} disabled:opacity-40`}>
                                {label(`col-${c.id}`, <><ClipboardPaste className="w-3.5 h-3.5" /> {c.label}</>)}
                            </button>
                        ))}
                        <button type="button" onClick={copyAll} disabled={!rows.length} className={`${btn} ${copied === 'all' ? 'border-emerald-300 text-emerald-600' : 'border-yellow-400 bg-yellow-300 text-gray-900 hover:bg-yellow-400'} disabled:opacity-40`}>
                            {label('all', <><ClipboardPaste className="w-3.5 h-3.5" /> Copiar tabla completa</>)}
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-auto">
                    {rows.length === 0 ? (
                        <p className="p-8 text-center text-sm text-gray-400">No hay productos publicados en la tienda. Publicalos desde Inventario y aparecen acá.</p>
                    ) : (
                        <table className="w-full text-sm min-w-[760px]">
                            <thead className="sticky top-0 bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
                                <tr>
                                    <th className="px-3 py-2 text-left">Título</th>
                                    <th className="px-3 py-2 text-right">Tienda</th>
                                    <th className="px-3 py-2 text-right">Precio ML</th>
                                    <th className="px-3 py-2 text-center">Stock</th>
                                    <th className="px-3 py-2 text-left">Condición</th>
                                    <th className="px-3 py-2 text-left">Descripción</th>
                                    <th className="px-3 py-2 text-center">Fotos</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {rows.map(r => (
                                    <tr key={r.key} className="align-top">
                                        <td className="px-3 py-2.5">
                                            <button type="button" onClick={() => copy(`t-${r.key}`, r.titulo)} title="Copiar título" className="flex items-start gap-2 text-left">
                                                {r.fotos[0] && <img src={r.fotos[0]} alt="" className="w-9 h-9 rounded-lg object-cover border border-gray-100 shrink-0" />}
                                                <span>
                                                    <span className="font-semibold text-gray-900">{copied === `t-${r.key}` ? '✓ Copiado' : r.titulo}</span>
                                                    <span className={`block text-[10px] ${r.titulo.length >= ML_TITLE_MAX ? 'text-amber-600' : 'text-gray-400'}`}>{r.titulo.length}/{ML_TITLE_MAX}</span>
                                                </span>
                                            </button>
                                        </td>
                                        <td className="px-3 py-2.5 text-right text-gray-400 tabular-nums whitespace-nowrap">{r.precioTienda ? money(r.precioTienda) : '—'}</td>
                                        <td className="px-3 py-2.5 text-right font-bold text-gray-900 tabular-nums whitespace-nowrap">
                                            {r.precioMl ? money(r.precioMl) : <span className="text-amber-600 font-medium text-xs">Sin precio</span>}
                                        </td>
                                        <td className="px-3 py-2.5 text-center tabular-nums">{r.stock}</td>
                                        <td className="px-3 py-2.5 text-gray-600">{r.condicion}</td>
                                        <td className="px-3 py-2.5 max-w-[260px]">
                                            {r.descripcion ? (
                                                <button type="button" onClick={() => copy(`d-${r.key}`, r.descripcion)} title="Copiar descripción" className="text-left text-xs text-gray-500 line-clamp-3 whitespace-pre-line hover:text-gray-800">
                                                    {copied === `d-${r.key}` ? '✓ Copiada' : r.descripcion}
                                                </button>
                                            ) : <span className="text-xs text-amber-600">Sin descripción</span>}
                                        </td>
                                        <td className="px-3 py-2.5 text-center text-gray-500 tabular-nums">{r.fotos.length}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <p className="px-4 sm:px-5 py-3 border-t border-gray-100 text-[11px] text-gray-400 leading-snug">
                    La descripción va sin negritas, emojis ni datos de contacto: Mercado Libre pausa publicaciones con WhatsApp, teléfonos o links. Tocá un título o una descripción para copiar solo ese.
                </p>
            </div>
        </div>
    );
}
