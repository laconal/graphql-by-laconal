import { Module } from '@nestjs/common';
import { DepositUseCase } from './application/use-cases/deposit.use-case.js';
import { TransferUseCase } from './application/use-cases/transfer.use-case.js';
import { WithdrawUseCase } from './application/use-cases/withdraw.use-case.js';
import { WalletService } from './application/wallet.service.js';
import { DepositController } from './controller/deposit-controller.js';
import { TransferController } from './controller/transfer-controller.js';
import { WithdrawController } from './controller/withdraw-controller.js';
import { accountPortToken } from './domain/ports/account.port.js';
import { transactionPortToken } from './domain/ports/transaction.port.js';
import { unitOfWorkPortToken } from './domain/ports/unit-of-work.port.js';
import { PostgresAccountRepository } from './infrastructure/persistence/postgres/account-repository.js';
import { PostgresUnitOfWork } from './infrastructure/persistence/postgres/postgres-unit-of-work.js';
import { PostgresTransactionRepository } from './infrastructure/persistence/postgres/transaction-repository.js';

@Module({
  providers: [
    // One PostgresUnitOfWork instance: the repositories read the open
    // transaction from it, so the token must resolve to the same object.
    PostgresUnitOfWork,
    { provide: unitOfWorkPortToken, useExisting: PostgresUnitOfWork },
    { provide: accountPortToken, useClass: PostgresAccountRepository },
    {
      provide: transactionPortToken,
      useClass: PostgresTransactionRepository,
    },
    WalletService,
    TransferUseCase,
    WithdrawUseCase,
    DepositUseCase,
    TransferController,
    WithdrawController,
    DepositController,
  ],
})
export class WalletModule {}
