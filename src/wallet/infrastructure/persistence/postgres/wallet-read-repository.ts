import { Injectable } from '@nestjs/common';
import {
  AccountSummary,
  MonthlyStat,
  TransactionRecord,
  UserMatch,
  WalletReadPort,
} from '../../../domain/ports/wallet-read.port.js';
import { AccountNumber } from '../../../domain/vo/account-number.vo.js';
import { Money } from '../../../domain/vo/money.vo.js';
import { PostgresUnitOfWork } from './postgres-unit-of-work.js';
import { transaction_to_domain } from './transaction-repository.js';

interface UserMatchRow {
  id: number;
  name: string;
  exact: boolean;
}

interface MonthlyStatRow {
  month: string;
  currency: string;
  income: string;
  expense: string;
  count: number;
}

/** Escapes the LIKE wildcards, so user input is matched literally. */
function escape_like(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

@Injectable()
export class PostgresWalletReadRepository implements WalletReadPort {
  constructor(private readonly unitOfWork: PostgresUnitOfWork) {}

  async find_users_by_name(text: string, limit: number): Promise<UserMatch[]> {
    const escaped = escape_like(text);
    const rows = await this.unitOfWork.client().$queryRaw<UserMatchRow[]>`
      SELECT id, name, name ILIKE ${escaped} AS exact
      FROM users
      WHERE name ILIKE ${`%${escaped}%`}
      ORDER BY exact DESC, id
      LIMIT ${limit}`;
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      exact: row.exact,
    }));
  }

  async find_accounts_by_user_id(userId: number): Promise<AccountSummary[]> {
    const accounts = await this.unitOfWork.client().account.findMany({
      where: { userId },
      orderBy: { id: 'asc' },
      select: { id: true, accountNumber: true, currency: true, balance: true },
    });
    return accounts.map((account) => ({
      id: account.id,
      accountNumber: AccountNumber.create(account.accountNumber.toString()),
      currency: account.currency,
      balance: Money.from(account.balance.toString()),
    }));
  }

  async find_transactions_by_account_ids(
    accountIds: readonly number[],
  ): Promise<TransactionRecord[][]> {
    const ids = [...accountIds];
    const rows = await this.unitOfWork.client().transaction.findMany({
      where: {
        OR: [{ fromAccountId: { in: ids } }, { toAccountId: { in: ids } }],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: {
        fromAccount: { select: { accountNumber: true } },
        toAccount: { select: { accountNumber: true } },
      },
    });

    const byAccount = new Map<number, TransactionRecord[]>(
      ids.map((id) => [id, []]),
    );
    for (const { fromAccount, toAccount, ...row } of rows) {
      const record: TransactionRecord = {
        transaction: transaction_to_domain(row),
        fromAccountNumber: fromAccount
          ? AccountNumber.create(fromAccount.accountNumber.toString())
          : null,
        toAccountNumber: toAccount
          ? AccountNumber.create(toAccount.accountNumber.toString())
          : null,
      };
      // A transfer between two requested accounts belongs to both lists.
      const owners = new Set([row.fromAccountId, row.toAccountId]);
      for (const owner of owners) {
        if (owner !== null) {
          byAccount.get(owner)?.push(record);
        }
      }
    }
    return ids.map((id) => byAccount.get(id) ?? []);
  }

  /**
   * Each half is driven by the index on its account column. A transaction
   * whose other side is also one of the user's accounts is skipped, so
   * moving money between own accounts is neither income nor expense.
   */
  async find_monthly_stats_by_user_id(userId: number): Promise<MonthlyStat[]> {
    const rows = await this.unitOfWork.client().$queryRaw<MonthlyStatRow[]>`
      SELECT to_char(m.created_at AT TIME ZONE 'UTC', 'YYYY-MM') AS month,
             m.currency,
             SUM(m.income)::text AS income,
             SUM(m.expense)::text AS expense,
             COUNT(*)::int AS count
      FROM (
        SELECT t.created_at, a.currency, t.amount AS income, 0::numeric AS expense
        FROM accounts a
        JOIN transactions t ON t.to_account = a.id
        WHERE a.user_id = ${userId}
          AND t.status = 'success'
          AND NOT EXISTS (
            SELECT 1 FROM accounts o
            WHERE o.id = t.from_account AND o.user_id = ${userId}
          )
        UNION ALL
        SELECT t.created_at, a.currency, 0::numeric, t.amount
        FROM accounts a
        JOIN transactions t ON t.from_account = a.id
        WHERE a.user_id = ${userId}
          AND t.status = 'success'
          AND NOT EXISTS (
            SELECT 1 FROM accounts o
            WHERE o.id = t.to_account AND o.user_id = ${userId}
          )
      ) m
      GROUP BY 1, 2
      ORDER BY 1, 2`;
    return rows.map((row) => ({
      month: row.month,
      currency: row.currency,
      income: Money.from(row.income),
      expense: Money.from(row.expense),
      count: row.count,
    }));
  }
}
