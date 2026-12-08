import { DomainError } from './domain.error.js';

export class AmbiguousUserNameError extends DomainError {
  constructor(details: { name: string; candidates: string }) {
    super(400, 'User name matches more than one user', details);
  }
}
