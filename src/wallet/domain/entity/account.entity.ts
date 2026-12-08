import {
  BalanceLimitExceededError,
  InsufficientFundsError,
  InvalidCurrencyError,
  NegativeBalanceError,
  NonPositiveAmountError,
} from '../exceptions/index.js';
import { AccountNumber } from '../vo/account-number.vo.js';
import { Money } from '../vo/money.vo.js';
import { User } from '../vo/user.vo.js';
import { Transaction } from './transaction.entity.js';

const currencyPattern = /^[A-Z]{3}$/;
/** The largest value `accounts.balance` (NUMERIC(16, 2)) can hold. */
const maxBalance = Money.from('99999999999999.99');

export interface AccountProps {
  id: number;
  accountNumber: AccountNumber;
  holder: User;
  currency: string;
  balance: Money;
  transactions?: readonly Transaction[];
}

export class Account {
  readonly id: number;
  readonly accountNumber: AccountNumber;
  readonly currency: string;
  private readonly holder: User;
  private readonly transactions: readonly Transaction[];
  private balance: Money;

  constructor(props: AccountProps) {
    if (!currencyPattern.test(props.currency)) {
      throw new InvalidCurrencyError({ currency: props.currency });
    }
    if (props.balance.is_negative()) {
      throw new NegativeBalanceError({
        accountNumber: props.accountNumber.to_string(),
        balance: props.balance.to_string(),
      });
    }
    if (props.balance.compare_to(maxBalance) > 0) {
      throw new BalanceLimitExceededError({
        accountNumber: props.accountNumber.to_string(),
        balance: props.balance.to_string(),
        amount: null,
        limit: maxBalance.to_string(),
      });
    }
    this.id = props.id;
    this.accountNumber = props.accountNumber;
    this.holder = props.holder;
    this.currency = props.currency;
    this.balance = props.balance;
    this.transactions = [...(props.transactions ?? [])];
  }

  get_balance(): Money {
    return this.balance;
  }

  get_holder(): User {
    return this.holder;
  }

  get_transactions(): readonly Transaction[] {
    return this.transactions;
  }

  deposit(amount: Money): void {
    this.assert_positive(amount);
    const balance = this.balance.add(amount);
    if (balance.compare_to(maxBalance) > 0) {
      throw new BalanceLimitExceededError({
        accountNumber: this.accountNumber.to_string(),
        balance: this.balance.to_string(),
        amount: amount.to_string(),
        limit: maxBalance.to_string(),
      });
    }
    this.balance = balance;
  }

  withdraw(amount: Money): void {
    this.assert_positive(amount);
    if (amount.compare_to(this.balance) > 0) {
      throw new InsufficientFundsError({
        accountNumber: this.accountNumber.to_string(),
        balance: this.balance.to_string(),
        requested: amount.to_string(),
      });
    }
    this.balance = this.balance.subtract(amount);
  }

  private assert_positive(amount: Money): void {
    if (!amount.is_positive()) {
      throw new NonPositiveAmountError({ amount: amount.to_string() });
    }
  }
}
