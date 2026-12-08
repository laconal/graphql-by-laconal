import { DomainError } from './domain.error.js';

export class BalanceLimitExceededError extends DomainError {
  constructor(details: {
    accountNumber: string;
    balance: string;
    /** The deposit that would exceed the limit; null for a stored balance. */
    amount: string | null;
    limit: string;
  }) {
    super(422, 'Balance limit exceeded', details);
  }
}
