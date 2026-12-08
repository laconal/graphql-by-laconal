/**
 * Fills an empty database with demo users, accounts in several currencies
 * and random transactions over the last six months.
 *
 *   npm run build && npm run db:seed
 *
 * Balances are replayed from the generated transactions, so the stored
 * `accounts.balance` always equals successful incoming minus successful
 * outgoing amounts. A withdrawal or transfer that the balance cannot cover
 * is stored as `failed`, the same way the mutations do it.
 *
 * Runs once: if any demo user already exists, it does nothing. Set SEED to
 * get a different (but repeatable) set of transactions.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import {
  TransactionStatus,
  TransactionType,
} from '../generated/prisma/enums.js';
import { Money } from '../wallet/domain/vo/money.vo.js';

interface DemoUser {
  name: string;
  email: string;
  currencies: string[];
}

const demoUsers: DemoUser[] = [
  // Two USD accounts, so Alice has transfers between her own accounts.
  {
    name: 'Alice',
    email: 'alice@example.com',
    currencies: ['USD', 'USD', 'EUR', 'GBP'],
  },
  { name: 'Bob', email: 'bob@example.com', currencies: ['USD', 'EUR'] },
  { name: 'Charlie', email: 'charlie@example.com', currencies: ['USD', 'GBP'] },
  { name: 'Diana', email: 'diana@example.com', currencies: ['EUR', 'GBP'] },
  // Contains "Alice": user(name: "Alice") still finds Alice, the exact match.
  {
    name: 'Alice Cooper',
    email: 'alice.cooper@example.com',
    currencies: ['USD'],
  },
];

const transactionCount = 200;
const periodDays = 180;
const dayMs = 24 * 60 * 60 * 1000;

interface SeedAccount {
  id: number;
  currency: string;
  /** Running balance in cents while the history is replayed. */
  cents: number;
}

interface SeedTransaction {
  type: TransactionType;
  fromAccountId: number | null;
  toAccountId: number | null;
  amount: string;
  status: TransactionStatus;
  createdAt: Date;
  updatedAt: Date;
}

/** mulberry32: a tiny seeded PRNG, so a given SEED gives the same data. */
function create_random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = create_random(Number(process.env.SEED ?? 1));

function random_int(min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(random() * items.length)];
}

function to_amount(cents: number): string {
  return Money.from_cents(BigInt(cents)).to_string();
}

function build_history(accounts: SeedAccount[]): SeedTransaction[] {
  const now = Date.now();
  const start = now - periodDays * dayMs;
  const history: SeedTransaction[] = [];

  const record = (
    type: TransactionType,
    from: SeedAccount | null,
    to: SeedAccount | null,
    cents: number,
    at: number,
    mayFail = true,
  ): void => {
    const covered = from === null || from.cents >= cents;
    let status: TransactionStatus = covered ? 'success' : 'failed';
    if (status === 'success' && mayFail) {
      const roll = random();
      // A few rejected attempts and refunds; neither moves money.
      if (roll < 0.04) {
        status = 'failed';
      } else if (roll < 0.07) {
        status = 'refunded';
      }
    }
    if (status === 'success') {
      if (from !== null) from.cents -= cents;
      if (to !== null) to.cents += cents;
    }
    const createdAt = new Date(at);
    history.push({
      type,
      fromAccountId: from?.id ?? null,
      toAccountId: to?.id ?? null,
      amount: to_amount(cents),
      status,
      createdAt,
      updatedAt: createdAt,
    });
  };

  // Every account starts with a successful deposit in the first week; the
  // random history begins after that.
  for (const account of accounts) {
    const at = start + random_int(0, 7 * dayMs);
    record('deposit', null, account, random_int(50_000, 300_000), at, false);
  }

  const times = Array.from({ length: transactionCount }, () =>
    random_int(start + 8 * dayMs, now),
  ).sort((a, b) => a - b);

  for (const at of times) {
    const roll = random();
    const account = pick(accounts);
    if (roll < 0.25) {
      record('deposit', null, account, random_int(2_000, 150_000), at);
    } else if (roll < 0.45) {
      record('withdraw', account, null, random_int(500, 40_000), at);
    } else {
      const peers = accounts.filter(
        (peer) => peer.id !== account.id && peer.currency === account.currency,
      );
      if (peers.length === 0) {
        record('withdraw', account, null, random_int(500, 40_000), at);
      } else {
        record('transfer', account, pick(peers), random_int(500, 60_000), at);
      }
    }
  }
  return history;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    const existing = await prisma.user.count({
      where: { email: { in: demoUsers.map((user) => user.email) } },
    });
    if (existing > 0) {
      console.log('Demo users already exist, nothing to seed.');
      return;
    }

    await prisma.$transaction(
      async (tx) => {
        const accounts: SeedAccount[] = [];
        for (const demo of demoUsers) {
          const user = await tx.user.create({
            data: {
              name: demo.name,
              email: demo.email,
              accounts: {
                create: demo.currencies.map((currency) => ({ currency })),
              },
            },
            include: { accounts: { orderBy: { id: 'asc' } } },
          });
          for (const account of user.accounts) {
            accounts.push({
              id: account.id,
              currency: account.currency,
              cents: 0,
            });
          }
        }

        const history = build_history(accounts);
        await tx.transaction.createMany({ data: history });
        for (const account of accounts) {
          await tx.account.update({
            where: { id: account.id },
            data: { balance: to_amount(account.cents) },
          });
        }
        console.log(
          `Seeded ${demoUsers.length} users, ${accounts.length} accounts, ${history.length} transactions.`,
        );
      },
      { timeout: 30_000 },
    );

    const users = await prisma.user.findMany({
      where: { email: { in: demoUsers.map((user) => user.email) } },
      orderBy: { id: 'asc' },
      include: { accounts: { orderBy: { id: 'asc' } } },
    });
    for (const user of users) {
      const accounts = user.accounts
        .map((a) => `${a.accountNumber} ${a.currency} ${a.balance.toFixed(2)}`)
        .join('; ');
      console.log(`${user.name}: ${accounts}`);
    }
  } finally {
    await prisma.$disconnect();
  }
}

await main();
