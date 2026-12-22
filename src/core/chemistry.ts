/** Atommassen und molare Massen aus Summenformeln wie C6H12O6 oder Ca(OH)2. */
import { CalcError } from './errors';

/**
 * Standardatommassen in g/mol nach IUPAC, geordnet nach Ordnungszahl. Bei Elementen ohne stabiles Isotop
 * (Tc, Pm, Po bis Ac und ab Np) steht die Masse eines langlebigen Isotops.
 */
export const ELEMENTS: Array<[symbol: string, mass: number]> = [
  ['H', 1.008], ['He', 4.0026], ['Li', 6.94], ['Be', 9.0122], ['B', 10.81], ['C', 12.011], ['N', 14.007],
  ['O', 15.999], ['F', 18.9984], ['Ne', 20.1797], ['Na', 22.9898], ['Mg', 24.305], ['Al', 26.9815],
  ['Si', 28.085], ['P', 30.9738], ['S', 32.06], ['Cl', 35.45], ['Ar', 39.95], ['K', 39.0983], ['Ca', 40.078],
  ['Sc', 44.9559], ['Ti', 47.867], ['V', 50.9415], ['Cr', 51.9961], ['Mn', 54.938], ['Fe', 55.845],
  ['Co', 58.9332], ['Ni', 58.6934], ['Cu', 63.546], ['Zn', 65.38], ['Ga', 69.723], ['Ge', 72.63],
  ['As', 74.9216], ['Se', 78.971], ['Br', 79.904], ['Kr', 83.798], ['Rb', 85.4678], ['Sr', 87.62],
  ['Y', 88.9058], ['Zr', 91.224], ['Nb', 92.9064], ['Mo', 95.95], ['Tc', 97.9072], ['Ru', 101.07],
  ['Rh', 102.9055], ['Pd', 106.42], ['Ag', 107.8682], ['Cd', 112.414], ['In', 114.818], ['Sn', 118.71],
  ['Sb', 121.76], ['Te', 127.6], ['I', 126.9045], ['Xe', 131.293], ['Cs', 132.9055], ['Ba', 137.327],
  ['La', 138.9055], ['Ce', 140.116], ['Pr', 140.9077], ['Nd', 144.242], ['Pm', 144.9128], ['Sm', 150.36],
  ['Eu', 151.964], ['Gd', 157.25], ['Tb', 158.9254], ['Dy', 162.5], ['Ho', 164.9303], ['Er', 167.259],
  ['Tm', 168.9342], ['Yb', 173.045], ['Lu', 174.97], ['Hf', 178.49], ['Ta', 180.9479], ['W', 183.84],
  ['Re', 186.207], ['Os', 190.23], ['Ir', 192.217], ['Pt', 195.084], ['Au', 196.9666], ['Hg', 200.592],
  ['Tl', 204.38], ['Pb', 207.2], ['Bi', 208.9804], ['Po', 209], ['At', 210], ['Rn', 222], ['Fr', 223],
  ['Ra', 226], ['Ac', 227], ['Th', 232.0377], ['Pa', 231.0359], ['U', 238.0289], ['Np', 237], ['Pu', 244],
  ['Am', 243], ['Cm', 247], ['Bk', 247], ['Cf', 251], ['Es', 252], ['Fm', 257], ['Md', 258], ['No', 259],
  ['Lr', 262], ['Rf', 267], ['Db', 268], ['Sg', 271], ['Bh', 274], ['Hs', 269], ['Mt', 276], ['Ds', 281],
  ['Rg', 281], ['Cn', 285], ['Nh', 286], ['Fl', 289], ['Mc', 288], ['Lv', 293], ['Ts', 294], ['Og', 294],
];

const MASS = new Map(ELEMENTS);

/** Kennung einer molaren Masse als Konstante, z. B. „mol_C2H6O“. */
export const MOLAR_PREFIX = 'mol_';

/** Klammern sind in Kennungen nicht erlaubt: ( → _l, ) → _r */
export function encodeFormula(f: string): string {
  return f.replace(/\(/g, '_l').replace(/\)/g, '_r');
}
export function decodeFormula(id: string): string {
  return id.replace(/_l/g, '(').replace(/_r/g, ')');
}

/** Summenformel mit tiefgestellten Zahlen: C6H12O6 → C₆H₁₂O₆ */
export function formulaLabel(f: string): string {
  return f.replace(/[0-9]/g, (d) => String.fromCharCode(0x2080 + Number(d)));
}

/** Zählt die Atome einer Summenformel; fehlende schließende Klammern am Ende werden ergänzt. */
export function parseFormula(f: string): Map<string, number> {
  let i = 0;
  const fail = (msg: string): never => {
    throw new CalcError('SYNTAX', msg);
  };
  const count = (): number => {
    const m = /^[0-9]+/.exec(f.slice(i));
    if (!m) return 1;
    i += m[0].length;
    const n = parseInt(m[0], 10);
    if (n === 0 || n > 9999) fail('In der Summenformel steht eine ungültige Anzahl.');
    return n;
  };
  const group = (depth: number): Map<string, number> => {
    const out = new Map<string, number>();
    const add = (m: Map<string, number>, k: number) => m.forEach((n, s) => out.set(s, (out.get(s) ?? 0) + n * k));
    while (i < f.length) {
      if (f[i] === '(') {
        i++;
        const inner = group(depth + 1);
        if (inner.size === 0) fail('Die Klammer in der Summenformel ist leer.');
        add(inner, count());
      } else if (f[i] === ')') {
        if (depth === 0) fail('Schließende Klammer ohne passende öffnende Klammer.');
        i++;
        return out;
      } else {
        const m = /^[A-Z][a-z]?/.exec(f.slice(i));
        if (!m || !MASS.has(m[0])) return fail('Die Summenformel ist nicht vollständig.');
        i += m[0].length;
        add(new Map([[m[0], 1]]), count());
      }
    }
    return out;
  };
  const atoms = group(0);
  if (atoms.size === 0) fail('Die Summenformel ist leer.');
  return atoms;
}

/** Molare Masse in g/mol. */
export function molarMass(f: string): number {
  let sum = 0;
  parseFormula(f).forEach((n, s) => {
    sum += n * MASS.get(s)!;
  });
  return Number(sum.toPrecision(12));
}
