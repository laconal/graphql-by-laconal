import { Context, Parent, ResolveField, Resolver } from '@nestjs/graphql';
import DataLoader from 'dataloader';
import { TransactionView } from '../application/wallet.service.js';
import { WalletReadService } from '../application/wallet-read.service.js';
import { AccountModel } from './dto/account.model.js';
import { TransactionModel } from './dto/transaction.model.js';

type TransactionsLoader = DataLoader<number, TransactionView[]>;

@Resolver(() => AccountModel)
export class AccountController {
  /**
   * One loader per GraphQL request (the context object is created per
   * request), so the transactions of all accounts in a response are read
   * with one query and nothing is cached between requests.
   */
  private readonly loaders = new WeakMap<object, TransactionsLoader>();

  constructor(private readonly walletReadService: WalletReadService) {}

  @ResolveField(() => [TransactionModel], {
    description: 'Incoming and outgoing transactions, newest first',
  })
  async transactions(
    @Parent() account: AccountModel,
    @Context() context: object,
  ): Promise<TransactionModel[]> {
    const views = await this.loader(context).load(account.id);
    return views.map((view) => TransactionModel.from_view(view));
  }

  private loader(context: object): TransactionsLoader {
    let loader = this.loaders.get(context);
    if (loader === undefined) {
      loader = new DataLoader((accountIds: readonly number[]) =>
        this.walletReadService.find_transactions(accountIds),
      );
      this.loaders.set(context, loader);
    }
    return loader;
  }
}
