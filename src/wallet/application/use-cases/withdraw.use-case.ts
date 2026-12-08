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

export interface WithdrawCommand {
  accountNumber: AccountNumber;
  amount: Money;
}

/**
 * Takes money out of an account. The row is locked, the funds are checked,
 * the balance is saved and a `withdraw` row is inserted, all in one
 * database transaction.
 */
@Injectable()
export class WithdrawUseCase {
  constructor(
    private readonly walletService: WalletService,
    @Inject(accountPortToken)
    private readonly accountRepository: AccountPort,
  ) {}

  async execute(command: WithdrawCommand): Promise<TransactionView> {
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
      type: 'withdraw',
      fromAccountId: accountId,
      toAccountId: null,
      amount,
    };

    const transaction = await this.walletService.run_or_record_failure(
      draft,
      async () => {
        const [account] = await this.accountRepository.lock_by_ids([accountId]);
        if (account === null) {
          throw new AccountNotFoundError({ accountId });
        }

        // Throws InsufficientFundsError.
        account.withdraw(amount);
        await this.accountRepository.save_balance(account);
      },
    );

    return {
      transaction,
      fromAccountNumber: accountNumber,
      toAccountNumber: null,
    };
  }
}
