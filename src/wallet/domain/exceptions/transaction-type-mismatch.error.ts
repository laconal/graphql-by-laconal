import { DomainError } from './domain.error.js';

export class TransactionTypeMismatchError extends DomainError {
  constructor(details: {
    type: string;
    fromAccountId: number | null;
    toAccountId: number | null;
  }) {
    super(422, 'Accounts do not match the transaction type', details);
  }
}
