import { DomainError } from './domain.error.js';

export class InvalidCurrencyError extends DomainError {
  constructor(details: { currency: string }) {
    super(400, 'Invalid currency code', details);
  }
}
