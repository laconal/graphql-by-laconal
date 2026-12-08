import { Inject, Injectable } from '@nestjs/common';
import {
  AccountNotFoundError,
  CurrencyMismatchError,
  SameAccountTransferError,
} from '../../domain/exceptions/index.js';
import type { AccountPort } from '../../domain/ports/account.port.js';
import { accountPortToken } from '../../domain/ports/account.port.js';
import { AccountNumber } from '../../domain/vo/account-number.vo.js';
import { Money } from '../../domain/vo/money.vo.js';
import {
  TransactionDraft,
  TransactionView,
  WalletService,
} from '../wallet.service.js';

export interface TransferCommand {
  fromAccountNumber: AccountNumber;
  toAccountNumber: AccountNumber;
  amount: Money;
}

/**
 * Moves money between two accounts of the same currency. Both rows are
 * locked, the sender's funds are checked, both balances are saved and a
 * `transfer` row is inserted, all in one database transaction.
 */
@Injectable()
export class TransferUseCase {
  constructor(
    private readonly walletService: WalletService,
    @Inject(accountPortToken)
    private readonly accountRepository: AccountPort,
  ) {}

  async execute(command: TransferCommand): Promise<TransactionView> {
    const { fromAccountNumber, toAccountNumber, amount } = command;
    this.walletService.assert_positive(amount);
    if (fromAccountNumber.equals(toAccountNumber)) {
      throw new SameAccountTransferError({
        accountNumber: fromAccountNumber.to_string(),
      });
    }

    const fromAccountId =
      await this.accountRepository.find_id_by_number(fromAccountNumber);
    if (fromAccountId === null) {
      throw new AccountNotFoundError({
        accountNumber: fromAccountNumber.to_string(),
      });
    }
    const toAccountId =
      await this.accountRepository.find_id_by_number(toAccountNumber);
    if (toAccountId === null) {
      throw new AccountNotFoundError({
        accountNumber: toAccountNumber.to_string(),
      });
    }

    const draft: TransactionDraft = {
      type: 'transfer',
      fromAccountId,
      toAccountId,
      amount,
    };

    const transaction = await this.walletService.run_or_record_failure(
      draft,
      async () => {
        const [sender, recipient] = await this.accountRepository.lock_by_ids([
          fromAccountId,
          toAccountId,
        ]);
        if (sender === null) {
          throw new AccountNotFoundError({ accountId: fromAccountId });
        }
        if (recipient === null) {
          throw new AccountNotFoundError({ accountId: toAccountId });
        }
        if (sender.currency !== recipient.currency) {
          throw new CurrencyMismatchError({
            fromCurrency: sender.currency,
            toCurrency: recipient.currency,
          });
        }

        // Throws InsufficientFundsError / BalanceLimitExceededError.
        sender.withdraw(amount);
        recipient.deposit(amount);
        // Both updates must succeed for the transfer to count; if either
        // throws, the whole transaction is rolled back.
        await this.accountRepository.save_balance(sender);
        await this.accountRepository.save_balance(recipient);
      },
    );

    return { transaction, fromAccountNumber, toAccountNumber };
  }
}
