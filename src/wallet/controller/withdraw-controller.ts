import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { WithdrawUseCase } from '../application/use-cases/withdraw.use-case.js';
import { AccountNumber } from '../domain/vo/account-number.vo.js';
import { Money } from '../domain/vo/money.vo.js';
import { TransactionModel } from './dto/transaction.model.js';
import { WithdrawInput } from './dto/withdraw.input.js';

@Resolver(() => TransactionModel)
export class WithdrawController {
  constructor(private readonly withdrawUseCase: WithdrawUseCase) {}

  @Mutation(() => TransactionModel, {
    description: 'Takes money out of an account',
  })
  async withdraw(
    @Args('input', { type: () => WithdrawInput }) input: WithdrawInput,
  ): Promise<TransactionModel> {
    const view = await this.withdrawUseCase.execute({
      accountNumber: AccountNumber.create(input.accountNumber),
      amount: Money.from(input.amount),
    });
    return TransactionModel.from_view(view);
  }
}
