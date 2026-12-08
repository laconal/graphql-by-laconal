import { DomainError } from './domain.error.js';

export class InvalidMoneyAmountError extends DomainError {
  constructor(details: { value: string }) {
    super(400, 'Invalid money amount', details);
  }
}
