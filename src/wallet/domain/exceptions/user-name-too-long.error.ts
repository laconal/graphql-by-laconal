import { DomainError } from './domain.error.js';

export class UserNameTooLongError extends DomainError {
  constructor(details: { field: string; maxLength: number }) {
    super(400, 'User name is too long', details);
  }
}
