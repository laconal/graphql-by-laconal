import { Field, Int, ObjectType } from '@nestjs/graphql';
import { MonthlyStat } from '../../domain/ports/wallet-read.port.js';

@ObjectType('MonthlyStat', {
  description:
    'Successful transactions of one month in one currency; transfers between own accounts are not counted',
})
export class MonthlyStatModel {
  @Field(() => String, { description: 'Calendar month in UTC, "YYYY-MM"' })
  month!: string;

  @Field(() => String, { description: 'ISO 4217 code, e.g. "USD"' })
  currency!: string;

  @Field(() => String, { description: 'Money received, e.g. "10.00"' })
  income!: string;

  @Field(() => String, { description: 'Money sent or withdrawn, e.g. "10.00"' })
  expense!: string;

  @Field(() => Int, { description: 'Number of transactions counted' })
  count!: number;

  static from_stat(stat: MonthlyStat): MonthlyStatModel {
    return {
      month: stat.month,
      currency: stat.currency,
      income: stat.income.to_string(),
      expense: stat.expense.to_string(),
      count: stat.count,
    };
  }
}
