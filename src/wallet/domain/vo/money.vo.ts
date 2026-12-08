import { InvalidMoneyAmountError } from '../exceptions/index.js';

const decimalPattern = /^([+-])?(\d+)(?:\.(\d+))?$/;
const scale = 2;
const centsPerUnit = 100n;

/**
 * An amount of money with exactly two decimal places.
 *
 * The value is kept as an integer number of cents, so arithmetic is exact.
 * Input with more than two decimals is rounded HALF_UP (half away from
 * zero): 10.004 -> 10.00, 10.005 -> 10.01, -10.005 -> -10.01.
 */
export class Money {
  private constructor(private readonly cents: bigint) {}

  static from(value: string | number): Money {
    return new Money(Money.parse_cents(Money.normalize(value)));
  }

  static from_cents(cents: bigint): Money {
    return new Money(cents);
  }

  static zero(): Money {
    return new Money(0n);
  }

  add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  subtract(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  compare_to(other: Money): -1 | 0 | 1 {
    if (this.cents === other.cents) {
      return 0;
    }
    return this.cents > other.cents ? 1 : -1;
  }

  equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  is_zero(): boolean {
    return this.cents === 0n;
  }

  is_positive(): boolean {
    return this.cents > 0n;
  }

  is_negative(): boolean {
    return this.cents < 0n;
  }

  to_cents(): bigint {
    return this.cents;
  }

  /** Always exactly two decimals: "10.00", "-0.50", "1234.56". */
  to_string(): string {
    const absolute = this.cents < 0n ? -this.cents : this.cents;
    const whole = absolute / centsPerUnit;
    const fraction = (absolute % centsPerUnit).toString().padStart(scale, '0');
    return `${this.cents < 0n ? '-' : ''}${whole}.${fraction}`;
  }

  // Built-in JS hooks, so template literals and JSON.stringify use the
  // formatted value (JSON.stringify cannot serialize the bigint field).
  toString(): string {
    return this.to_string();
  }

  toJSON(): string {
    return this.to_string();
  }

  private static normalize(value: string | number): string {
    if (typeof value === 'string') {
      return value.trim();
    }
    if (!Number.isFinite(value)) {
      throw new InvalidMoneyAmountError({ value: String(value) });
    }
    // String(1.005) is "1.005", while 1.005.toFixed(20) exposes the binary
    // approximation "1.00499999...". Fall back to toFixed only for numbers
    // printed in exponent notation (e.g. 1e-7).
    const text = String(value);
    return text.includes('e') ? value.toFixed(20) : text;
  }

  private static parse_cents(text: string): bigint {
    const match = decimalPattern.exec(text);
    if (match === null) {
      throw new InvalidMoneyAmountError({ value: text });
    }
    const [, sign, whole, fraction = ''] = match;
    const digits = fraction.padEnd(scale + 1, '0');
    let cents = BigInt(whole) * centsPerUnit + BigInt(digits.slice(0, scale));
    if (Number(digits[scale]) >= 5) {
      cents += 1n;
    }
    return sign === '-' ? -cents : cents;
  }
}
