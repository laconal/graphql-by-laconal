import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserView } from '../../application/wallet-read.service.js';

@ObjectType('User')
export class UserModel {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  name!: string;

  static from_view(view: UserView): UserModel {
    return { id: view.id, name: view.name };
  }
}
