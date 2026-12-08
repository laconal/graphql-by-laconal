import { DomainError } from './domain.error.js';

export class NonPositiveAmountError extends DomainError {
  constructor(details: { amount: string }) {
    super(400, 'Amount must be positive', details);
  }
}
