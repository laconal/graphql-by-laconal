import { Field, InputType } from '@nestjs/graphql';
import { amountDescription } from './amount.field.js';

@InputType()
export class TransferInput {
  @Field(() => String)
  fromAccountNumber!: string;

  @Field(() => String)
  toAccountNumber!: string;

  @Field(() => String, { description: amountDescription })
  amount!: string;
}
