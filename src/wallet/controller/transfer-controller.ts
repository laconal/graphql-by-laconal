import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { TransferUseCase } from '../application/use-cases/transfer.use-case.js';
import { AccountNumber } from '../domain/vo/account-number.vo.js';
import { Money } from '../domain/vo/money.vo.js';
import { TransactionModel } from './dto/transaction.model.js';
import { TransferInput } from './dto/transfer.input.js';

@Resolver(() => TransactionModel)
export class TransferController {
  constructor(private readonly transferUseCase: TransferUseCase) {}

  @Mutation(() => TransactionModel, {
    description: 'Moves money between two accounts of the same currency',
  })
  async transfer(
    @Args('input', { type: () => TransferInput }) input: TransferInput,
  ): Promise<TransactionModel> {
    const view = await this.transferUseCase.execute({
      fromAccountNumber: AccountNumber.create(input.fromAccountNumber),
      toAccountNumber: AccountNumber.create(input.toAccountNumber),
      amount: Money.from(input.amount),
    });
    return TransactionModel.from_view(view);
  }
}
