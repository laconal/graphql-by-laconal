import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { DepositUseCase } from '../application/use-cases/deposit.use-case.js';
import { AccountNumber } from '../domain/vo/account-number.vo.js';
import { Money } from '../domain/vo/money.vo.js';
import { DepositInput } from './dto/deposit.input.js';
import { TransactionModel } from './dto/transaction.model.js';

@Resolver(() => TransactionModel)
export class DepositController {
  constructor(private readonly depositUseCase: DepositUseCase) {}

  @Mutation(() => TransactionModel, {
    description: 'Puts money into an account from outside',
  })
  async deposit(
    @Args('input', { type: () => DepositInput }) input: DepositInput,
  ): Promise<TransactionModel> {
    const view = await this.depositUseCase.execute({
      accountNumber: AccountNumber.create(input.accountNumber),
      amount: Money.from(input.amount),
    });
    return TransactionModel.from_view(view);
  }
}
