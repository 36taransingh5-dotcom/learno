import { R, Rational } from "./rational";

/**
 * A linear expression as a map from variable to coefficient. The key "" is the constant.
 * Zero coefficients are never stored, so two equal expressions have identical maps.
 */
export type Linear = ReadonlyMap<string, Rational>;

export function linear(terms: Record<string, number | Rational>): Linear {
  const m = new Map<string, Rational>();
  for (const [k, v] of Object.entries(terms)) {
    const r = typeof v === "number" ? R(v) : v;
    if (!r.isZero()) m.set(k, r);
  }
  return m;
}

export function linearEquals(a: Linear, b: Linear): boolean {
  if (a.size !== b.size) return false;
  for (const [k, v] of a) {
    const w = b.get(k);
    if (!w || !w.eq(v)) return false;
  }
  return true;
}

/** Evaluates the expression with the given variable values (used by tests as an oracle). */
export function evaluateLinear(e: Linear, values: Record<string, number>): number {
  let total = 0;
  for (const [k, v] of e) total += v.toNumber() * (k === "" ? 1 : (values[k] ?? NaN));
  return total;
}

/** Canonical text, variables in alphabetical order then the constant: "3x - 2y + 5". */
export function formatLinear(e: Linear, opts: { latex?: boolean } = {}): string {
  const keys = [...e.keys()].filter((k) => k !== "").sort();
  if (e.has("")) keys.push("");
  if (keys.length === 0) return "0";
  const minus = opts.latex ? "-" : "−";
  return keys
    .map((k, i) => {
      const c = e.get(k)!;
      const negative = c.n < 0;
      const abs = negative ? c.neg() : c;
      let body: string;
      if (k === "") body = abs.toFractionString();
      else if (abs.eq(R(1))) body = k;
      else body = abs.isInteger() ? `${abs.n}${k}` : `${abs.toFractionString()}${k}`;
      if (i === 0) return negative ? `${minus}${body}` : body;
      return negative ? ` ${minus} ${body}` : ` + ${body}`;
    })
    .join("");
}

export type ParsedLinear = {
  expr: Linear;
  /** True when written as simplified terms: no brackets, no repeated letters, one constant. */
  simplified: boolean;
};

type Token =
  | { t: "num"; v: Rational }
  | { t: "var"; v: string }
  | { t: "op"; v: "+" | "-" | "*" | "/" }
  | { t: "lp" }
  | { t: "rp" };

function tokenize(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === " ") {
      i++;
    } else if (/[0-9.]/.test(ch)) {
      const m = /^\d*\.?\d+|^\d+\.?/.exec(input.slice(i));
      if (!m) return null;
      const r = Rational.fromDecimalString(m[0].endsWith(".") ? m[0].slice(0, -1) : m[0]);
      if (!r) return null;
      tokens.push({ t: "num", v: r });
      i += m[0].length;
    } else if (/[a-z]/.test(ch)) {
      tokens.push({ t: "var", v: ch });
      i++;
    } else if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ t: "op", v: ch });
      i++;
    } else if (ch === "(") {
      tokens.push({ t: "lp" });
      i++;
    } else if (ch === ")") {
      tokens.push({ t: "rp" });
      i++;
    } else {
      return null;
    }
  }
  return tokens;
}

class ParseError extends Error {}

/**
 * Parses pupil input such as "3x + 2y - 4", "2(x + 3)" or "x/2 + 1".
 * Input must already be normalised (lowercase, ASCII minus, "×" as "*").
 * Returns null when the input is not a linear expression we can read.
 */
export function parseLinear(input: string): ParsedLinear | null {
  const maybeTokens = tokenize(input);
  if (!maybeTokens || maybeTokens.length === 0) return null;
  const tokens: Token[] = maybeTokens;
  let pos = 0;
  let usedBrackets = false;
  let usedOperators = false;
  const peek = () => tokens[pos];

  const add = (a: Linear, b: Linear, sign: 1 | -1): Linear => {
    const m = new Map(a);
    for (const [k, v] of b) {
      const sum = (m.get(k) ?? R(0)).add(sign === 1 ? v : v.neg());
      if (sum.isZero()) m.delete(k);
      else m.set(k, sum);
    }
    return m;
  };
  const isConstant = (e: Linear) => e.size === 0 || (e.size === 1 && e.has(""));
  const constantOf = (e: Linear) => e.get("") ?? R(0);
  const scale = (e: Linear, c: Rational): Linear => {
    const m = new Map<string, Rational>();
    for (const [k, v] of e) {
      const p = v.mul(c);
      if (!p.isZero()) m.set(k, p);
    }
    return m;
  };
  const multiply = (a: Linear, b: Linear): Linear => {
    if (isConstant(a)) return scale(b, constantOf(a));
    if (isConstant(b)) return scale(a, constantOf(b));
    throw new ParseError("not linear");
  };

  // Top-level term shapes, for the "simplified" check.
  const termKeys: string[] = [];
  let allTermsSimple = true;

  function parseExpr(topLevel: boolean): Linear {
    let result: Linear = new Map();
    let first = true;
    while (true) {
      let sign: 1 | -1 = 1;
      const tok = peek();
      if (tok?.t === "op" && (tok.v === "+" || tok.v === "-")) {
        sign = tok.v === "-" ? -1 : 1;
        pos++;
      } else if (!first) {
        break;
      }
      const start = pos;
      const term = parseTerm();
      if (topLevel) {
        const simple = isSimpleTerm(tokens.slice(start, pos));
        if (!simple) allTermsSimple = false;
        const keys = [...term.keys()];
        if (term.size === 0) allTermsSimple = false; // e.g. "0x"
        termKeys.push(keys.length === 1 ? keys[0] : "?");
      }
      result = add(result, term, sign);
      first = false;
      const next = peek();
      if (!next || !(next.t === "op" && (next.v === "+" || next.v === "-"))) break;
    }
    return result;
  }

  function parseTerm(): Linear {
    let value = parseFactor();
    while (true) {
      const tok = peek();
      if (!tok) break;
      if (tok.t === "op" && (tok.v === "*" || tok.v === "/")) {
        usedOperators = true;
        pos++;
        const rhs = parseFactor();
        if (tok.v === "*") value = multiply(value, rhs);
        else {
          if (!isConstant(rhs) || constantOf(rhs).isZero()) throw new ParseError("bad division");
          value = scale(value, R(1).div(constantOf(rhs)));
        }
      } else if (tok.t === "num" || tok.t === "var" || tok.t === "lp") {
        // Implicit multiplication: "3x", "2(x+1)", "x(3)" is unusual but linear.
        if (tok.t === "num") throw new ParseError("number after term"); // "x3" or "2 3"
        value = multiply(value, parseFactor());
      } else break;
    }
    return value;
  }

  function parseFactor(): Linear {
    const tok = peek();
    if (!tok) throw new ParseError("unexpected end");
    pos++;
    if (tok.t === "num") return tok.v.isZero() ? new Map() : new Map([["", tok.v]]);
    if (tok.t === "var") return new Map([[tok.v, R(1)]]);
    if (tok.t === "lp") {
      usedBrackets = true;
      const inner = parseExpr(false);
      if (peek()?.t !== "rp") throw new ParseError("missing )");
      pos++;
      return inner;
    }
    if (tok.t === "op" && tok.v === "-") return scale(parseFactor(), R(-1));
    throw new ParseError("unexpected token");
  }

  try {
    const expr = parseExpr(true);
    if (pos !== tokens.length) return null;
    const uniqueKeys = new Set(termKeys).size === termKeys.length && !termKeys.includes("?");
    return {
      expr,
      simplified: !usedBrackets && !usedOperators && allTermsSimple && uniqueKeys,
    };
  } catch (e) {
    if (e instanceof ParseError || e instanceof RangeError) return null;
    throw e;
  }
}

/** A simplified term is a number, a letter, or a number then a letter: "4", "x", "3x". */
function isSimpleTerm(tokens: Token[]): boolean {
  if (tokens.length === 1) return tokens[0].t === "num" || tokens[0].t === "var";
  return tokens.length === 2 && tokens[0].t === "num" && tokens[1].t === "var";
}
