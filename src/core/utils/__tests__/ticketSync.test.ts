import { describe, it, expect } from 'vitest';
import {
  toggleTicketSelectionWithSync,
  trimTicketSelectionToLimit,
} from '../ticketNumbers';

describe('ticketNumbers - Sincronización bidireccional de espacios y números', () => {
  it('debe recortar el array de números seleccionados cuando el usuario baja la cantidad de espacios', () => {
    expect(trimTicketSelectionToLimit([5, 12, 20, 44], 2)).toEqual([5, 12]);
    expect(trimTicketSelectionToLimit([9, 3, 15], 1)).toEqual([3]);
    expect(trimTicketSelectionToLimit([1, 2], 5)).toEqual([1, 2]);
  });

  it('debe incrementar automáticamente el contador de espacios al marcar números por encima del límite actual', () => {
    // Caso: targetCount = 1 con [5] seleccionado, usuario marca 12 -> pasa a [5, 12] y targetCount = 2
    const step1 = toggleTicketSelectionWithSync([5], 12, 1, 50);
    expect(step1.nextNumbers).toEqual([5, 12]);
    expect(step1.nextTargetCount).toBe(2);

    // Usuario marca otro número 25 -> pasa a [5, 12, 25] y targetCount = 3
    const step2 = toggleTicketSelectionWithSync(step1.nextNumbers, 25, step1.nextTargetCount, 50);
    expect(step2.nextNumbers).toEqual([5, 12, 25]);
    expect(step2.nextTargetCount).toBe(3);
  });

  it('no debe incrementar ni agregar por encima de maxAvailable', () => {
    const res = toggleTicketSelectionWithSync([0, 1], 2, 2, 2);
    expect(res.nextNumbers).toEqual([0, 1]);
    expect(res.nextTargetCount).toBe(2);
  });

  it('debe permitir desmarcar un número manteniendo targetCount para reelegir', () => {
    const res = toggleTicketSelectionWithSync([5, 12], 12, 2, 50);
    expect(res.nextNumbers).toEqual([5]);
    expect(res.nextTargetCount).toBe(2);
  });
});
