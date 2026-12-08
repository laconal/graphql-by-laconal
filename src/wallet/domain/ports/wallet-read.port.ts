import { Transaction } from '../entity/transaction.entity.js';
import { AccountNumber } from '../vo/account-number.vo.js';
import { Money } from '../vo/money.vo.js';

export const walletReadPortToken = Symbol('WalletReadPort');

export interface UserMatch {
  id: number;
  name: string;
  /** The name equals the searched text, ignoring case. */
  exact: boolean;
}

export interface AccountSummary {
  id: number;
  accountNumber: AccountNumber;
  currency: string;
  /** The stored `accounts.balance`. */
  balance: Money;
}

export interface TransactionRecord {
  transaction: Transaction;
  fromAccountNumber: AccountNumber | null;
  toAccountNumber: AccountNumber | null;
}

export interface MonthlyStat {
  /** Calendar month in UTC, `YYYY-MM`. */
  month: string;
  currency: string;
  income: Money;
  expense: Money;
  /** Number of transactions counted in income and expense. */
  count: number;
}

/** Read side of the wallet: queries only, never takes locks. */
export interface WalletReadPort {
  /**
   * Users whose name contains `text`, ignoring case. Exact matches
   * come first, then the rest by id; at most `limit` rows.
   */
  find_users_by_name(text: string, limit: number): Promise<UserMatch[]>;

  /** The user's accounts, ordered by id. */
  find_accounts_by_user_id(userId: number): Promise<AccountSummary[]>;

  /**
   * Incoming and outgoing transactions of each account, newest first,
   * one list per id in the order of `accountIds`. A transfer between two
   * of the given accounts appears in both lists.
   */
  find_transactions_by_account_ids(
    accountIds: readonly number[],
  ): Promise<TransactionRecord[][]>;

  /**
   * Successful transactions of the user's accounts grouped by UTC month
   * and currency, oldest month first. Transfers between two accounts of
   * the same user are left out.
   */
  find_monthly_stats_by_user_id(userId: number): Promise<MonthlyStat[]>;
}
