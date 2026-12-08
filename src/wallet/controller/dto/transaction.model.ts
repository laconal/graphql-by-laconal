import { Field, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import {
  TransactionStatus,
  TransactionType,
} from '../../../generated/prisma/enums.js';
import { TransactionView } from '../../application/wallet.service.js';

registerEnumType(TransactionType, { name: 'TransactionType' });
registerEnumType(TransactionStatus, { name: 'TransactionStatus' });

@ObjectType('Transaction')
export class TransactionModel {
  @Field(() => Int)
  id!: number;

  @Field(() => TransactionType)
  type!: TransactionType;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => String, { nullable: true })
  fromAccountNumber!: string | null;

  @Field(() => String, { nullable: true })
  toAccountNumber!: string | null;

  @Field(() => String, { description: 'Always two decimals, e.g. "10.00"' })
  amount!: string;

  @Field(() => Date)
  createdAt!: Date;

  static from_view(view: TransactionView): TransactionModel {
    const { transaction } = view;
    return {
      id: transaction.id,
      type: transaction.type,
      status: transaction.status,
      fromAccountNumber: view.fromAccountNumber?.to_string() ?? null,
      toAccountNumber: view.toAccountNumber?.to_string() ?? null,
      amount: transaction.amount.to_string(),
      createdAt: transaction.createdAt,
    };
  }
}
