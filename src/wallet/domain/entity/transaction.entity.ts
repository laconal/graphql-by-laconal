import {
  SameAccountTransferError,
  TransactionAmountTooSmallError,
  TransactionTypeMismatchError,
} from '../exceptions/index.js';
import { Money } from '../vo/money.vo.js';

export const transactionStatuses = ['success', 'failed', 'refunded'] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

export const transactionTypes = ['transfer', 'deposit', 'withdraw'] as const;
export type TransactionType = (typeof transactionTypes)[number];

const minAmount = Money.from('0.01');

export interface TransactionProps {
  id: number;
  type: TransactionType;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: Money;
  status: TransactionStatus;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A money movement, as stored in `transactions`:
 * - transfer: from one account to another (both accounts set);
 * - deposit: into an account from outside (only `toAccountId`);
 * - withdraw: out of an account (only `fromAccountId`).
 */
export class Transaction {
  readonly id: number;
  readonly type: TransactionType;
  readonly fromAccountId: number | null;
  readonly toAccountId: number | null;
  readonly amount: Money;
  readonly status: TransactionStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  constructor(props: TransactionProps) {
    Transaction.validate_accounts(props);
    if (props.amount.compare_to(minAmount) < 0) {
      throw new TransactionAmountTooSmallError({
        amount: props.amount.to_string(),
        minimum: minAmount.to_string(),
      });
    }
    this.id = props.id;
    this.type = props.type;
    this.fromAccountId = props.fromAccountId;
    this.toAccountId = props.toAccountId;
    this.amount = props.amount;
    this.status = props.status;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }

  private static validate_accounts(props: TransactionProps): void {
    const hasFrom = props.fromAccountId !== null;
    const hasTo = props.toAccountId !== null;
    const isValid =
      (props.type === 'transfer' && hasFrom && hasTo) ||
      (props.type === 'deposit' && !hasFrom && hasTo) ||
      (props.type === 'withdraw' && hasFrom && !hasTo);
    if (!isValid) {
      throw new TransactionTypeMismatchError({
        type: props.type,
        fromAccountId: props.fromAccountId,
        toAccountId: props.toAccountId,
      });
    }
    if (
      props.fromAccountId !== null &&
      props.fromAccountId === props.toAccountId
    ) {
      throw new SameAccountTransferError({ accountId: props.fromAccountId });
    }
  }
}
