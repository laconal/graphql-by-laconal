import { Field, InputType } from '@nestjs/graphql';
import { amountDescription } from './amount.field.js';

@InputType()
export class DepositInput {
  @Field(() => String)
  accountNumber!: string;

  @Field(() => String, { description: amountDescription })
  amount!: string;
}
