import { InvalidAccountNumberError } from '../exceptions/index.js';

const accountNumberPattern = /^\d{14}$/;

/** A 14-digit account number, e.g. "10000000000000". */
export class AccountNumber {
  private constructor(private readonly value: string) {}

  static create(value: string): AccountNumber {
    const accountNumber = value.trim();
    if (!accountNumberPattern.test(accountNumber)) {
      throw new InvalidAccountNumberError({ accountNumber: value });
    }
    return new AccountNumber(accountNumber);
  }

  equals(other: AccountNumber): boolean {
    return this.value === other.value;
  }

  to_string(): string {
    return this.value;
  }

  // Built-in JS hooks, so template literals and JSON.stringify use the value.
  toString(): string {
    return this.value;
  }

  toJSON(): string {
    return this.value;
  }
}
