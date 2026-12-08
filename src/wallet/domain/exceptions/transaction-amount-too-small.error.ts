import { DomainError } from './domain.error.js';

export class TransactionAmountTooSmallError extends DomainError {
  constructor(details: { amount: string; minimum: string }) {
    super(400, 'Transaction amount is below the minimum', details);
  }
}
