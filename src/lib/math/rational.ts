/**
 * Exact rational numbers, so marking never depends on floating point.
 * Kept small on purpose: Year 7 numbers stay far inside safe integer range,
 * and every operation throws rather than silently losing precision.
 */
export class Rational {
  readonly n: number;
  readonly d: number;

  private constructor(n: number, d: number) {
    this.n = n;
    this.d = d;
  }

  static of(n: number, d = 1): Rational {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) {
      throw new RangeError(`Rational needs safe integers, got ${n}/${d}`);
    }
    if (d === 0) throw new RangeError("Denominator is zero");
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(Math.abs(n), d);
    return new Rational(n / g || 0, d / g);
  }

  /** Parses an exact decimal string like "-3.05" or ".5". Returns null if it is not one. */
  static fromDecimalString(s: string): Rational | null {
    const m = /^([+-]?)(\d*)(?:\.(\d+))?$/.exec(s);
    if (!m || (m[2] === "" && m[3] === undefined)) return null;
    const sign = m[1] === "-" ? -1 : 1;
    const whole = m[2] || "0";
    const frac = m[3] ?? "";
    if (whole.length + frac.length > 15) return null;
    const n = Number(whole + frac);
    return Rational.of(sign * n, 10 ** frac.length);
  }

  add(o: Rational): Rational {
    return Rational.of(safe(this.n * o.d + o.n * this.d), safe(this.d * o.d));
  }
  sub(o: Rational): Rational {
    return Rational.of(safe(this.n * o.d - o.n * this.d), safe(this.d * o.d));
  }
  mul(o: Rational): Rational {
    return Rational.of(safe(this.n * o.n), safe(this.d * o.d));
  }
  div(o: Rational): Rational {
    if (o.n === 0) throw new RangeError("Division by zero");
    return Rational.of(safe(this.n * o.d), safe(this.d * o.n));
  }
  neg(): Rational {
    return Rational.of(-this.n, this.d);
  }
  eq(o: Rational): boolean {
    return this.n === o.n && this.d === o.d;
  }
  isInteger(): boolean {
    return this.d === 1;
  }
  isZero(): boolean {
    return this.n === 0;
  }
  toNumber(): number {
    return this.n / this.d;
  }

  /** True when the decimal form terminates (denominator only has factors 2 and 5). */
  isTerminating(): boolean {
    let d = this.d;
    while (d % 2 === 0) d /= 2;
    while (d % 5 === 0) d /= 5;
    return d === 1;
  }

  /** Exact decimal string, e.g. 7/4 -> "1.75". Throws for recurring decimals. */
  toDecimalString(): string {
    if (!this.isTerminating()) throw new RangeError(`${this.n}/${this.d} does not terminate`);
    let places = 0;
    let scale = 1;
    while ((scale * this.n) % this.d !== 0) {
      scale *= 10;
      places++;
    }
    const scaled = Math.abs(safe((scale * this.n) / this.d));
    const sign = this.n < 0 ? "-" : "";
    if (places === 0) return sign + String(scaled);
    const digits = String(scaled).padStart(places + 1, "0");
    return `${sign}${digits.slice(0, -places)}.${digits.slice(-places)}`;
  }

  /** "3/4", "-5/2" or "7" for integers. */
  toFractionString(): string {
    return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`;
  }

  toString(): string {
    return this.toFractionString();
  }
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

export function lcm(a: number, b: number): number {
  return Math.abs((a / gcd(a, b)) * b);
}

function safe(x: number): number {
  if (!Number.isSafeInteger(x)) throw new RangeError(`Overflow: ${x}`);
  return x;
}

export const R = (n: number, d = 1) => Rational.of(n, d);
