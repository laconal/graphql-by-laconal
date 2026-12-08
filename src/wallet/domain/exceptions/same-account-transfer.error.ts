import { DomainError } from './domain.error.js';

export class SameAccountTransferError extends DomainError {
  constructor(details: { accountNumber: string } | { accountId: number }) {
    super(400, 'Cannot transfer to the same account', details);
  }
}
