import { DomainError } from './domain.error.js';

export class InvalidAccountNumberError extends DomainError {
  constructor(details: { accountNumber: string }) {
    super(400, 'Account number must have 14 digits', details);
  }
}
