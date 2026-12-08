import { Inject, Injectable, Logger } from '@nestjs/common';
import { NonPositiveAmountError } from '../domain/exceptions/index.js';
import {
  Transaction,
  TransactionType,
} from '../domain/entity/transaction.entity.js';
import type { TransactionPort } from '../domain/ports/transaction.port.js';
import { transactionPortToken } from '../domain/ports/transaction.port.js';
import type { UnitOfWorkPort } from '../domain/ports/unit-of-work.port.js';
import { unitOfWorkPortToken } from '../domain/ports/unit-of-work.port.js';
import { AccountNumber } from '../domain/vo/account-number.vo.js';
import { Money } from '../domain/vo/money.vo.js';

export interface TransactionDraft {
  type: TransactionType;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: Money;
}

export interface TransactionView {
  transaction: Transaction;
  fromAccountNumber: AccountNumber | null;
  toAccountNumber: AccountNumber | null;
}

/** Steps shared by the wallet use cases. */
@Injectable()
export class WalletService {
  private readonly logger = new Logger(WalletService.name);

  constructor(
    @Inject(unitOfWorkPortToken)
    private readonly unitOfWork: UnitOfWorkPort,
    @Inject(transactionPortToken)
    private readonly transactionRepository: TransactionPort,
  ) {}

  /**
   * Runs `work` in one database transaction and records it as `success`.
   * Any error rolls everything back (releasing the row locks); the attempt
   * is then stored separately with status `failed` and the error is
   * rethrown.
   */
  async run_or_record_failure(
    draft: TransactionDraft,
    work: () => Promise<void>,
  ): Promise<Transaction> {
    try {
      return await this.unitOfWork.run(async () => {
        await work();
        return this.transactionRepository.create({
          ...draft,
          status: 'success',
        });
      });
    } catch (error) {
      await this.record_failure(draft);
      throw error;
    }
  }

  assert_positive(amount: Money): void {
    if (!amount.is_positive()) {
      throw new NonPositiveAmountError({ amount: amount.to_string() });
    }
  }

  private async record_failure(draft: TransactionDraft): Promise<void> {
    try {
      await this.transactionRepository.create({ ...draft, status: 'failed' });
    } catch (error) {
      this.logger.error(
        `Could not record failed ${draft.type}`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }
}
