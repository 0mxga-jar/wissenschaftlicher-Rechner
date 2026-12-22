import { describe, it, expect } from 'vitest';
import {
  DEFAULT_FORMAT,
  ELEMENTS,
  Real,
  calculate,
  encodeFormula,
  decodeFormula,
  engRow,
  formulaLabel,
  molarMass,
  parseFormula,
  rErf,
  rErfc,
  rGamma,
  rowToText,
  formatNumber,
} from '../../src/core';
import { tokenLabel, tokenSrc } from '../../src/editor/tokens';
import { ctx, dec, err, num, show } from './helpers';

const rel = (a: number, b: number): number => Math.abs(a / b - 1);

describe('Kehrwerte der Winkelfunktionen', () => {
  it('exakte Werte', () => {
    expect(show('sec(60)')).toBe('2');
    expect(show('csc(30)')).toBe('2');
    expect(show('cot(45)')).toBe('1');
    expect(show('cot(90)')).toBe('0');
    expect(show('cot(30)')).toBe('√3');
    expect(show('sec(pi/3)', 'exact', ctx({ angle: 'RAD' }))).toBe('2');
  });
  it('numerische Werte', () => {
    expect(num('sec(1)', ctx({ angle: 'RAD' }))).toBeCloseTo(1 / Math.cos(1), 13);
    expect(num('csc(1)', ctx({ angle: 'RAD' }))).toBeCloseTo(1 / Math.sin(1), 13);
    expect(num('cot(1)', ctx({ angle: 'RAD' }))).toBeCloseTo(1 / Math.tan(1), 13);
  });
  it('nicht definierte Stellen', () => {
    expect(err('sec(90)').code).toBe('DOMAIN');
    expect(err('csc(180)').code).toBe('DOMAIN');
    expect(err('cot(0)').code).toBe('DOMAIN');
  });
});

describe('log₂, Γ, erf', () => {
  it('log₂', () => {
    expect(show('lb(1024)')).toBe('10');
    expect(show('lb(1/8)')).toBe('−3');
    expect(num('lb(10)')).toBeCloseTo(Math.log2(10), 14);
    expect(err('lb(0)').code).toBe('DOMAIN');
  });
  it('Γ (Referenz: SciPy)', () => {
    expect(show('Γ(5)')).toBe('24');
    const ref: Array<[number, number]> = [
      [0.5, Math.sqrt(Math.PI)],
      [-1.5, 2.363271801207355],
      [4.5, 11.631728396567448],
      [20.3, 2.972461075235571e+17],
      [150.7, 1.269878477586582e+262],
      [-0.3, -4.326851108825195],
    ];
    for (const [x, y] of ref) expect(rel(rGamma(new Real(x, null)).n, y), `Γ(${x})`).toBeLessThan(1e-12);
    expect(err('Γ(0)').code).toBe('DOMAIN');
    expect(err('Γ(-3)').code).toBe('DOMAIN');
    expect(err('Γ(172)').code).toBe('OVERFLOW');
  });
  it('erf und erfc (Referenz: SciPy)', () => {
    const ref: Array<[number, number, number]> = [
      [0.1, 0.1124629160182849, 0.8875370839817152],
      [0.5, 0.5204998778130465, 0.4795001221869535],
      [1, 0.8427007929497148, 0.15729920705028516],
      [1.99, 0.995111413199617, 0.004888586800383002],
      [2, 0.9953222650189527, 0.004677734981047266],
      [2.5, 0.999593047982555, 0.00040695201744495886],
      [3.7, 0.9999998328489421, 1.6715105790914599e-07],
      [-0.8, -0.7421009647076605, 1.7421009647076606],
      [-2.2, -0.9981371537020182, 1.998137153702018],
    ];
    for (const [x, f, fc] of ref) {
      expect(rel(rErf(new Real(x, null)).n, f), `erf(${x})`).toBeLessThan(1e-13);
      expect(rel(rErfc(new Real(x, null)).n, fc), `erfc(${x})`).toBeLessThan(1e-12);
    }
    expect(show('erf(0)')).toBe('0');
    expect(show('erfc(0)')).toBe('1');
    expect(num('erfc(30)')).toBe(0);
  });
});

describe('Technische Schreibweise und SI-Vorsätze', () => {
  const eng = (x: number, si = false): string => rowToText(engRow(new Real(x, null), si));
  it('Exponent ist immer durch 3 teilbar', () => {
    expect(eng(47000)).toBe('47×10³');
    expect(eng(0.000047)).toBe('47×10⁻⁶');
    expect(eng(-1234567)).toBe('−1,234567×10⁶');
    expect(eng(999.9999999999)).toBe('1×10³');
    expect(eng(5)).toBe('5×10⁰');
    expect(eng(0)).toBe('0');
  });
  it('mit SI-Vorsatz', () => {
    expect(eng(47000, true)).toBe('47 k');
    expect(eng(3.3e-9, true)).toBe('3,3 n');
    expect(eng(5, true)).toBe('5');
    expect(eng(1.5e20, true)).toBe('150×10¹⁸');
  });
  it('Zahlenformat Eng', () => {
    const f = { ...DEFAULT_FORMAT, mode: 'eng' as const };
    expect(formatNumber(22000, f)).toBe('22×10³');
    expect(formatNumber(0.5, f)).toBe('500×10⁻³');
    expect(formatNumber(12.5, f)).toBe('12,5');
  });
  it('Vorsätze lassen sich eingeben', () => {
    expect(show('5@si_k ')).toBe('5000');
    expect(show('4.7@si_k ×10@si_u ')).toBe('47/1000');
    expect(show('1/2@si_k ')).toBe('1/2000');
    expect(show('2@si_k ^2')).toBe('4000000');
    expect(show('3@si_T ÷3@si_G ')).toBe('1000');
    expect(tokenLabel('@si_u')).toBe('µ');
    expect(show(`5${tokenSrc('@si_m')}+1`)).toBe('201/200');
  });
});

describe('Molare Masse', () => {
  it('Summenformeln', () => {
    expect(molarMass('H2O')).toBeCloseTo(18.015, 6);
    expect(molarMass('C6H12O6')).toBeCloseTo(180.156, 6);
    expect(molarMass('Ca(OH)2')).toBeCloseTo(74.092, 6);
    expect(molarMass('Al2(SO4)3')).toBeCloseTo(342.131, 6);
    expect(molarMass('CO')).toBeCloseTo(28.01, 6);
    expect(molarMass('Co')).toBeCloseTo(58.9332, 6);
    expect([...parseFormula('CH3(CH2)4OH')]).toEqual([
      ['C', 5],
      ['H', 12],
      ['O', 1],
    ]);
  });
  it('ungültige Formeln', () => {
    for (const f of ['', '2H', 'Xx', 'H)', '()', 'H0', 'h2o']) expect(() => molarMass(f), f).toThrow();
  });
  it('als Wert im Ausdruck', () => {
    const id = `$mol_${encodeFormula('Ca(OH)2')}`;
    expect(id).toBe('$mol_Ca_lOH_r2');
    expect(decodeFormula(encodeFormula('Al2(SO4)3'))).toBe('Al2(SO4)3');
    expect(tokenLabel(id)).toBe('M(Ca(OH)₂)');
    expect(formulaLabel('C6H12O6')).toBe('C₆H₁₂O₆');
    expect(dec(`2×${tokenSrc(id)}`)).toBe('148,184');
    expect(calculate(`${tokenSrc('$mol_H2O')}`, ctx()).kind).toBe('real');
  });
  it('118 Elemente, jedes Symbol einmal', () => {
    expect(ELEMENTS).toHaveLength(118);
    expect(new Set(ELEMENTS.map((e) => e[0])).size).toBe(118);
    expect(ELEMENTS.every(([s, m]) => /^[A-Z][a-z]?$/.test(s) && m > 1)).toBe(true);
  });
});
