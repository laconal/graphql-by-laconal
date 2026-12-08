import { DomainError } from './domain.error.js';

export class NegativeBalanceError extends DomainError {
  constructor(details: { accountNumber: string; balance: string }) {
    super(422, 'Account balance must not be negative', details);
  }
}
