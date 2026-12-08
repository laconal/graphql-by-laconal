# Decisions

Why this project is built the way it is, in the owner's own words. Each
`<!-- OWNER: ... -->` block is for you to replace with your answer.


## Money type

Chosen: `DECIMAL(16, 2)` in the database, `Money` (integer cents) in code,
decimal strings such as `"10.50"` in GraphQL (`prisma/schema.prisma`,
`src/wallet/domain/vo/money.vo.ts`).

<!-- OWNER: which type you store and return amounts as, and why; what the
README output would look like with the other option -->


## Primary keys and seed data

Chosen: `SERIAL` ids; demo data comes from a script that inserts without
explicit ids and runs once (`src/scripts/seed.ts`, `npm run db:seed`).

<!-- OWNER: what happens on the first insert after the seed, and how you
handled it -->


## Balance and available

Chosen: `balance` is the stored `accounts.balance`, updated by the mutations
in the same database transaction as the `success` row; `available` equals
`balance`, as the schema has no holds (`src/wallet/application/wallet-read.service.ts`).

<!-- OWNER: which transactions count towards balance and towards available
(statuses, holds, parent_id), with an example from the data -->


## Monthly stats

Chosen: one row per UTC month and currency; only `success` transactions;
transfers between two accounts of the same user are left out; computed by
one SQL aggregate (`src/wallet/infrastructure/persistence/postgres/wallet-read-repository.ts`).

<!-- OWNER: how months are cut (time zone), what counts as income and
expense (own-account transfers, refunds, chargebacks), and what you do about
accounts in different currencies -->


## Mutations and concurrency

Chosen: one database transaction per mutation, account rows locked with
`SELECT ... FOR UPDATE` in ascending id order
(`src/wallet/infrastructure/persistence/postgres/account-repository.ts`).

<!-- OWNER: what stops two concurrent withdrawals or transfers from
overdrawing an account when the app runs in two replicas -->


## Nested data in GraphQL

Chosen: `@ResolveField` per relation: `user` → `accounts` → `transactions`
(batched per request with DataLoader) and `monthlyStats` (SQL aggregate)
(`src/wallet/controller/user-controller.ts`, `src/wallet/controller/account-controller.ts`).

<!-- OWNER: how user -> accounts -> transactions / monthlyStats are loaded,
and what queries hit the database for the README query (without
transactions) -->


## Database initialization

Chosen: _not decided yet_

<!-- OWNER: how and where migrations run, what happens when two replicas
start at the same time, and how you would make them run exactly once -->


## Dockerfile

Chosen: _not decided yet_

<!-- OWNER: what ends up in the final image and why; its size and start
time -->


## Template conventions

Chosen: _not decided yet_

<!-- OWNER: which conventions from .claude/skills you kept, changed or
removed, and why -->


## What I delegated

Chosen: _not decided yet_

<!-- OWNER: what you wrote or decided yourself, what you delegated to a
tool, and how you checked the result -->


## User name

Chosen: one `users.name` column instead of firstname / middlename /
lastname; existing users get their parts joined with spaces
(`prisma/migrations/20261208120000_user_name/migration.sql`).

<!-- OWNER: why this and not the alternatives, in your own words -->


## Finding a user by name

Chosen: `user(name:)` matches `name ILIKE '%text%'` with wildcards in the
input escaped; one match is returned, an exact case-insensitive match wins
over partial ones, several partial matches are an error, none is `null`
(`src/wallet/application/wallet-read.service.ts`).

<!-- OWNER: why this and not the alternatives, in your own words -->
