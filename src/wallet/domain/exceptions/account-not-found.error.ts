import { DomainError } from './domain.error.js';

export class AccountNotFoundError extends DomainError {
  constructor(details: { accountNumber: string } | { accountId: number }) {
    super(404, 'Account not found', details);
  }
}
