export type Rational = {
  numerator: number;
  denominator: number;
};

export const createRational = (numerator: number, denominator: number = 1): Rational => {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    throw new Error('Non-finite value for rational');
  }
  if (denominator === 0) {
    throw new Error('Division by zero in rational');
  }
  const sign = Math.sign(denominator) === -1 ? -1 : 1;
  const n = numerator * sign;
  const d = Math.abs(denominator);
  const g = gcd(Math.abs(n), d);
  return { numerator: n / g, denominator: d / g };
};

export const gcd = (a: number, b: number): number => {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
};

export const add = (a: Rational, b: Rational): Rational =>
  createRational(
    a.numerator * b.denominator + b.numerator * a.denominator,
    a.denominator * b.denominator,
  );

export const sub = (a: Rational, b: Rational): Rational =>
  createRational(
    a.numerator * b.denominator - b.numerator * a.denominator,
    a.denominator * b.denominator,
  );

export const mul = (a: Rational, b: Rational): Rational =>
  createRational(a.numerator * b.numerator, a.denominator * b.denominator);

export const div = (a: Rational, b: Rational): Rational => {
  if (b.numerator === 0) {
    throw new Error('Divide by zero');
  }
  return createRational(a.numerator * b.denominator, a.denominator * b.numerator);
};

export const isInteger = (a: Rational): boolean => a.denominator === 1;

export const equals = (a: Rational, b: Rational): boolean =>
  a.numerator === b.numerator && a.denominator === b.denominator;

export const toNumber = (a: Rational): number => a.numerator / a.denominator;

export const toString = (a: Rational): string => {
  if (a.denominator === 1) return `${a.numerator}`;
  return `(${a.numerator}/${a.denominator})`;
};
