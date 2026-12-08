import {
  EmptyUserNameError,
  InvalidEmailError,
  UserNameTooLongError,
} from '../exceptions/index.js';

const maxNameLength = 255;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UserProps {
  name: string;
  email: string;
}

/** The person who holds an account. Compared by value, not by id. */
export class User {
  readonly name: string;
  readonly email: string;

  private constructor(props: UserProps) {
    this.name = props.name;
    this.email = props.email;
  }

  static create(props: UserProps): User {
    return new User({
      name: User.validate_name(props.name),
      email: User.validate_email(props.email),
    });
  }

  equals(other: User): boolean {
    return this.name === other.name && this.email === other.email;
  }

  private static validate_name(value: string): string {
    const name = value.trim();
    if (name.length === 0) {
      throw new EmptyUserNameError({ field: 'name' });
    }
    if (name.length > maxNameLength) {
      throw new UserNameTooLongError({
        field: 'name',
        maxLength: maxNameLength,
      });
    }
    return name;
  }

  private static validate_email(value: string): string {
    const email = value.trim().toLowerCase();
    if (!emailPattern.test(email)) {
      throw new InvalidEmailError({ email: value });
    }
    return email;
  }
}
