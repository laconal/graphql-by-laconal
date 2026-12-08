import { DomainError } from './domain.error.js';

export class EmptyUserNameError extends DomainError {
  constructor(details: { field: string }) {
    super(400, 'User name must not be empty', details);
  }
}
