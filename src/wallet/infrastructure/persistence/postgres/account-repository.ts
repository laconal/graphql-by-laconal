import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { Account } from '../../../domain/entity/account.entity.js';
import { AccountPort } from '../../../domain/ports/account.port.js';
import { AccountNumber } from '../../../domain/vo/account-number.vo.js';
import { Money } from '../../../domain/vo/money.vo.js';
import { User } from '../../../domain/vo/user.vo.js';
import { PostgresUnitOfWork } from './postgres-unit-of-work.js';

interface AccountRow {
  id: number;
  account_number: string;
  currency: string;
  balance: string;
  firstname: string;
  lastname: string;
  middlename: string | null;
  email: string;
}

@Injectable()
export class PostgresAccountRepository implements AccountPort {
  constructor(private readonly unitOfWork: PostgresUnitOfWork) {}

  async find_id_by_number(
    accountNumber: AccountNumber,
  ): Promise<number | null> {
    const account = await this.unitOfWork.client().account.findUnique({
      where: { accountNumber: BigInt(accountNumber.to_string()) },
      select: { id: true },
    });
    return account?.id ?? null;
  }

  /**
   * Locks the accounts with SELECT ... FOR UPDATE until the surrounding
   * unit of work ends, and returns them in the order of `accountIds`
   * (null for an id that no longer exists).
   * Rows are always locked in ascending id order, so concurrent opposite
   * transfers (A -> B and B -> A) wait for each other instead of
   * deadlocking. Must be called inside a unit of work.
   */
  async lock_by_ids(accountIds: number[]): Promise<(Account | null)[]> {
    const tx = this.unitOfWork.transaction_client();
    const rows = await tx.$queryRaw<AccountRow[]>`
      SELECT a.id,
             a.account_number::text AS account_number,
             a.currency,
             a.balance::text AS balance,
             u.firstname,
             u.lastname,
             u.middlename,
             u.email
      FROM accounts a
      JOIN users u ON u.id = a.user_id
      WHERE a.id IN (${Prisma.join(accountIds)})
      ORDER BY a.id
      FOR UPDATE OF a`;

    const accounts = new Map(
      rows.map((row) => [row.id, PostgresAccountRepository.to_domain(row)]),
    );
    return accountIds.map((id) => accounts.get(id) ?? null);
  }

  /** Must be called inside a unit of work, after `lock_by_ids`. */
  async save_balance(account: Account): Promise<void> {
    await this.unitOfWork.transaction_client().account.update({
      where: { id: account.id },
      data: { balance: account.get_balance().to_string() },
    });
  }

  private static to_domain(row: AccountRow): Account {
    return new Account({
      id: row.id,
      accountNumber: AccountNumber.create(row.account_number),
      currency: row.currency,
      balance: Money.from(row.balance),
      holder: User.create({
        firstname: row.firstname,
        lastname: row.lastname,
        middlename: row.middlename,
        email: row.email,
      }),
    });
  }
}
