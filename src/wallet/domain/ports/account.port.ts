import { Account } from '../entity/account.entity.js';
import { AccountNumber } from '../vo/account-number.vo.js';

export const accountPortToken = Symbol('AccountPort');

export interface AccountPort {
  /** The account id, or null if there is no such account. */
  find_id_by_number(accountNumber: AccountNumber): Promise<number | null>;

  /**
   * Locks the accounts until the surrounding unit of work ends and returns
   * them in the order of `accountIds`, with null for an id that no longer
   * exists. Must be called inside a unit of work; implementations lock in
   * a fixed order to avoid deadlocks.
   */
  lock_by_ids(accountIds: number[]): Promise<(Account | null)[]>;

  /** Must be called inside a unit of work, after `lock_by_ids`. */
  save_balance(account: Account): Promise<void>;
}
