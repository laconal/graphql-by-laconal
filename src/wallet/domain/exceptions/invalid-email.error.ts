import { DomainError } from './domain.error.js';

export class InvalidEmailError extends DomainError {
  constructor(details: { email: string }) {
    super(400, 'Invalid email', details);
  }
}
