import { Field, ObjectType } from '@nestjs/graphql';
import { AccountView } from '../../application/wallet-read.service.js';

@ObjectType('Account')
export class AccountModel {
  /** Internal id, used to load nested fields; not part of the schema. */
  id!: number;

  @Field(() => String, { description: '14 digits, e.g. "10000000000000"' })
  accountNumber!: string;

  @Field(() => String, { description: 'ISO 4217 code, e.g. "USD"' })
  currency!: string;

  @Field(() => String, { description: 'Always two decimals, e.g. "10.00"' })
  balance!: string;

  @Field(() => String, {
    description:
      'What can be withdrawn or transferred now; equal to balance, as there are no holds',
  })
  available!: string;

  static from_view(view: AccountView): AccountModel {
    return {
      id: view.id,
      accountNumber: view.accountNumber.to_string(),
      currency: view.currency,
      balance: view.balance.to_string(),
      available: view.available.to_string(),
    };
  }
}
