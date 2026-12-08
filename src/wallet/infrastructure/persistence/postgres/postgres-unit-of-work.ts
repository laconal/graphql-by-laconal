import { AsyncLocalStorage } from 'node:async_hooks';
import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../prisma/prisma.service.js';
import { UnitOfWorkPort } from '../../../domain/ports/unit-of-work.port.js';

/**
 * Runs work in one PostgreSQL transaction. The transaction client is kept
 * in AsyncLocalStorage, so repositories called inside `run` use it
 * automatically and the use cases never see Prisma.
 */
@Injectable()
export class PostgresUnitOfWork implements UnitOfWorkPort {
  private readonly storage = new AsyncLocalStorage<Prisma.TransactionClient>();

  constructor(private readonly prisma: PrismaService) {}

  /**
   * COMMIT when `work` resolves, ROLLBACK when it throws; either one
   * releases the row locks taken inside. A nested call joins the
   * transaction that is already open.
   */
  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.storage.getStore() !== undefined) {
      return work();
    }
    return this.prisma.$transaction((tx) => this.storage.run(tx, work));
  }

  /** The current transaction client, or the plain client outside `run`. */
  client(): Prisma.TransactionClient {
    return this.storage.getStore() ?? this.prisma;
  }

  /** The current transaction client; throws outside `run`. */
  transaction_client(): Prisma.TransactionClient {
    const tx = this.storage.getStore();
    if (tx === undefined) {
      throw new Error('This operation must run inside a unit of work');
    }
    return tx;
  }
}
