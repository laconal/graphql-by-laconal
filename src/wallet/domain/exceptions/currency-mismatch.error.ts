import { DomainError } from './domain.error.js';

export class CurrencyMismatchError extends DomainError {
  constructor(details: { fromCurrency: string; toCurrency: string }) {
    super(422, 'Currency mismatch', details);
  }
}
