import { Inject, Injectable } from '@nestjs/common';
import { AccountNotFoundError } from '../../domain/exceptions/index.js';
import type { AccountPort } from '../../domain/ports/account.port.js';
import { accountPortToken } from '../../domain/ports/account.port.js';
import { AccountNumber } from '../../domain/vo/account-number.vo.js';
import { Money } from '../../domain/vo/money.vo.js';
import {
  TransactionDraft,
  TransactionView,
  WalletService,
} from '../wallet.service.js';

export interface DepositCommand {
  accountNumber: AccountNumber;
  amount: Money;
}

/**
 * Puts money into an account from outside. The row is locked, the balance
 * is increased and saved and a `deposit` row is inserted, all in one
 * database transaction.
 */
@Injectable()
export class DepositUseCase {
  constructor(
    private readonly walletService: WalletService,
    @Inject(accountPortToken)
    private readonly accountRepository: AccountPort,
  ) {}

  async execute(command: DepositCommand): Promise<TransactionView> {
    const { accountNumber, amount } = command;
    this.walletService.assert_positive(amount);

    const accountId =
      await this.accountRepository.find_id_by_number(accountNumber);
    if (accountId === null) {
      throw new AccountNotFoundError({
        accountNumber: accountNumber.to_string(),
      });
    }

    const draft: TransactionDraft = {
      type: 'deposit',
      fromAccountId: null,
      toAccountId: accountId,
      amount,
    };

    const transaction = await this.walletService.run_or_record_failure(
      draft,
      async () => {
        const [account] = await this.accountRepository.lock_by_ids([accountId]);
        if (account === null) {
          throw new AccountNotFoundError({ accountId });
        }

        // Throws BalanceLimitExceededError.
        account.deposit(amount);
        await this.accountRepository.save_balance(account);
      },
    );

    return {
      transaction,
      fromAccountNumber: null,
      toAccountNumber: accountNumber,
    };
  }
}
