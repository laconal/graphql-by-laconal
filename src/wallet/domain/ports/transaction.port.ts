import {
  Transaction,
  TransactionStatus,
  TransactionType,
} from '../entity/transaction.entity.js';
import { Money } from '../vo/money.vo.js';

export const transactionPortToken = Symbol('TransactionPort');

export interface NewTransaction {
  type: TransactionType;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: Money;
  status: TransactionStatus;
}

export interface TransactionPort {
  /**
   * Inserts in the current unit of work, or on its own outside one (used
   * to keep `failed` attempts after a rollback).
   */
  create(data: NewTransaction): Promise<Transaction>;
}
