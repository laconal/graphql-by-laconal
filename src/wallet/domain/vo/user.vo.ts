import {
  EmptyUserNameError,
  InvalidEmailError,
  UserNameTooLongError,
} from '../exceptions/index.js';

const maxNameLength = 255;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface UserProps {
  firstname: string;
  lastname: string;
  middlename?: string | null;
  email: string;
}

/** The person who holds an account. Compared by value, not by id. */
export class User {
  readonly firstname: string;
  readonly lastname: string;
  readonly middlename: string | null;
  readonly email: string;

  private constructor(props: Required<UserProps>) {
    this.firstname = props.firstname;
    this.lastname = props.lastname;
    this.middlename = props.middlename;
    this.email = props.email;
  }

  static create(props: UserProps): User {
    const middlename = props.middlename?.trim() || null;
    return new User({
      firstname: User.validate_name(props.firstname, 'firstname'),
      lastname: User.validate_name(props.lastname, 'lastname'),
      middlename:
        middlename === null
          ? null
          : User.validate_name(middlename, 'middlename'),
      email: User.validate_email(props.email),
    });
  }

  equals(other: User): boolean {
    return (
      this.firstname === other.firstname &&
      this.lastname === other.lastname &&
      this.middlename === other.middlename &&
      this.email === other.email
    );
  }

  private static validate_name(value: string, field: string): string {
    const name = value.trim();
    if (name.length === 0) {
      throw new EmptyUserNameError({ field });
    }
    if (name.length > maxNameLength) {
      throw new UserNameTooLongError({ field, maxLength: maxNameLength });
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
