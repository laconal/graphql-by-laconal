import { Args, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import { WalletReadService } from '../application/wallet-read.service.js';
import { AccountModel } from './dto/account.model.js';
import { MonthlyStatModel } from './dto/monthly-stat.model.js';
import { UserModel } from './dto/user.model.js';

@Resolver(() => UserModel)
export class UserController {
  constructor(private readonly walletReadService: WalletReadService) {}

  @Query(() => UserModel, {
    nullable: true,
    description:
      'The user whose name contains `name`, ignoring case; an exact match wins over partial ones. Null if nobody matches, an error if several do',
  })
  async user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserModel | null> {
    const user = await this.walletReadService.find_user_by_name(name);
    return user === null ? null : UserModel.from_view(user);
  }

  @ResolveField(() => [AccountModel])
  async accounts(@Parent() user: UserModel): Promise<AccountModel[]> {
    const accounts = await this.walletReadService.find_accounts(user.id);
    return accounts.map((account) => AccountModel.from_view(account));
  }

  @ResolveField(() => [MonthlyStatModel])
  async monthlyStats(@Parent() user: UserModel): Promise<MonthlyStatModel[]> {
    const stats = await this.walletReadService.find_monthly_stats(user.id);
    return stats.map((stat) => MonthlyStatModel.from_stat(stat));
  }
}
