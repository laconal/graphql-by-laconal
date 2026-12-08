import { DomainError } from './domain.error.js';

export class InsufficientFundsError extends DomainError {
  constructor(details: {
    accountNumber: string;
    balance: string;
    requested: string;
  }) {
    super(422, 'Insufficient funds', details);
  }
}
