import { Inject, Injectable } from '@nestjs/common';
import {
  AmbiguousUserNameError,
  EmptyUserNameError,
} from '../domain/exceptions/index.js';
import type {
  AccountSummary,
  MonthlyStat,
  WalletReadPort,
} from '../domain/ports/wallet-read.port.js';
import { walletReadPortToken } from '../domain/ports/wallet-read.port.js';
import { AccountNumber } from '../domain/vo/account-number.vo.js';
import { Money } from '../domain/vo/money.vo.js';
import { TransactionView } from './wallet.service.js';

/** How many candidates an ambiguous name error lists. */
const maxCandidates = 10;

export interface UserView {
  id: number;
  name: string;
}

export interface AccountView {
  id: number;
  accountNumber: AccountNumber;
  currency: string;
  balance: Money;
  available: Money;
}

/** Queries behind the `user` GraphQL query and its nested fields. */
@Injectable()
export class WalletReadService {
  constructor(
    @Inject(walletReadPortToken)
    private readonly walletRead: WalletReadPort,
  ) {}

  /**
   * Finds the one user whose name contains `name`, ignoring case and
   * extra spaces. If several match, a user whose name equals `name`
   * wins; otherwise the name is ambiguous. Returns null when nobody
   * matches.
   */
  async find_user_by_name(name: string): Promise<UserView | null> {
    const text = name.trim().replace(/\s+/g, ' ');
    if (text.length === 0) {
      throw new EmptyUserNameError({ field: 'name' });
    }

    const matches = await this.walletRead.find_users_by_name(
      text,
      maxCandidates + 1,
    );
    if (matches.length === 0) {
      return null;
    }
    const exact = matches.filter((match) => match.exact);
    const [match] = exact.length > 0 ? exact : matches;
    if (matches.length === 1 || exact.length === 1) {
      return { id: match.id, name: match.name };
    }

    const candidates = matches.slice(0, maxCandidates).map((m) => m.name);
    if (matches.length > maxCandidates) {
      candidates.push('...');
    }
    throw new AmbiguousUserNameError({
      name: text,
      candidates: candidates.join(', '),
    });
  }

  async find_accounts(userId: number): Promise<AccountView[]> {
    const accounts = await this.walletRead.find_accounts_by_user_id(userId);
    return accounts.map((account) => WalletReadService.to_view(account));
  }

  /** One list per id, in the order of `accountIds` (DataLoader contract). */
  find_transactions(
    accountIds: readonly number[],
  ): Promise<TransactionView[][]> {
    return this.walletRead.find_transactions_by_account_ids(accountIds);
  }

  find_monthly_stats(userId: number): Promise<MonthlyStat[]> {
    return this.walletRead.find_monthly_stats_by_user_id(userId);
  }

  /**
   * The schema has no holds or pending transactions: every stored
   * transaction is final, so the whole balance is available.
   */
  private static to_view(account: AccountSummary): AccountView {
    return { ...account, available: account.balance };
  }
}
