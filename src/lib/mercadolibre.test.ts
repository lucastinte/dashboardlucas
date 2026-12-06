import { describe, expect, it } from 'vitest';
import type { Item } from '../types';
import { celda, mlDescripcion, mlPrecio, mlRows, mlTitulo } from './mercadolibre';

const item = (o: Partial<Item>): Item => ({ id: 'x', productName: 'P', purchasePrice: 1, quantity: 1, date: '', status: 'in_stock', condition: 'nuevo', itemType: 'resale', publicInStore: true, ...o } as Item);

describe('mercadolibre', () => {
    it('precio con margen redondeado a la centena', () => {
        expect(mlPrecio(50000, 25)).toBe(62500);
        expect(mlPrecio(36659, 20)).toBe(44000);
        expect(mlPrecio(0, 30)).toBe(0);
    });

    it('título sin emojis y de hasta 60 caracteres', () => {
        expect(mlTitulo('🔌 Cargador Boost 12V')).toBe('Cargador Boost 12V');
        const t = mlTitulo('Adaptador Acer ODK410 USB-C a HDMI 4K 60Hz Thunderbolt 3 4 compatible con todo');
        expect(t.length).toBeLessThanOrEqual(60);
        expect(t.endsWith(' ')).toBe(false);
    });

    it('descripción sin negritas, emojis ni contacto', () => {
        const d = mlDescripcion('⚡ **Salida:** 30V\n📦 **Condición:** nuevo en caja\n💬 **Contacto:** escribime un mensaje directo');
        expect(d).toBe('Salida: 30V\nCondición: nuevo en caja');
    });

    it('agrupa lotes publicados, suma stock y usa el precio más alto', () => {
        const rows = mlRows([
            item({ id: 'a', productName: 'Funda Mini', quantity: 2, salePrice: 50000, description: '🛡 **Protección:** total' }),
            item({ id: 'b', productName: 'funda  mini', quantity: 1, salePrice: 55000 }),
            item({ id: 'c', productName: 'Oculto', publicInStore: false }),
            item({ id: 'd', productName: 'Propio', itemType: 'personal' }),
        ], 10);
        expect(rows).toHaveLength(1);
        expect(rows[0]).toMatchObject({ titulo: 'Funda Mini', stock: 3, precioTienda: 55000, precioMl: 60500, descripcion: 'Protección: total', condicion: 'Nuevo' });
    });

    it('celdas multilínea van entre comillas para pegar en Excel', () => {
        expect(celda('a\nb "c"')).toBe('"a\nb ""c"""');
        expect(celda(100)).toBe('100');
    });
});
