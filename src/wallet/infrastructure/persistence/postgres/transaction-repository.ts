import { Injectable } from '@nestjs/common';
import { Transaction as TransactionRow } from '../../../../generated/prisma/client.js';
import { Transaction } from '../../../domain/entity/transaction.entity.js';
import {
  NewTransaction,
  TransactionPort,
} from '../../../domain/ports/transaction.port.js';
import { Money } from '../../../domain/vo/money.vo.js';
import { PostgresUnitOfWork } from './postgres-unit-of-work.js';

@Injectable()
export class PostgresTransactionRepository implements TransactionPort {
  constructor(private readonly unitOfWork: PostgresUnitOfWork) {}

  /**
   * Inserts in the current unit of work, or on its own outside one (used
   * to keep `failed` attempts after a rollback).
   */
  async create(data: NewTransaction): Promise<Transaction> {
    const row = await this.unitOfWork.client().transaction.create({
      data: {
        type: data.type,
        fromAccountId: data.fromAccountId,
        toAccountId: data.toAccountId,
        amount: data.amount.to_string(),
        status: data.status,
      },
    });
    return PostgresTransactionRepository.to_domain(row);
  }

  private static to_domain(row: TransactionRow): Transaction {
    return new Transaction({
      id: row.id,
      type: row.type,
      fromAccountId: row.fromAccountId,
      toAccountId: row.toAccountId,
      amount: Money.from(row.amount.toString()),
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
