Wallet
======

Backend for a wallet: NestJS + Prisma + GraphQL + Docker.

The full task description is provided separately. You are responsible for
everything in your final repository, including what came with this template.

Before submitting, answer every `<!-- OWNER: ... -->` block in
[`DECISIONS.md`](DECISIONS.md) yourself, in your own words.


## Getting started

```bash
make up     # docker compose up (database + app replicas behind nginx)
make down   # stop and remove containers and volumes
```

Locally, with `DATABASE_URL` pointing at PostgreSQL:

```bash
npm run build
npm run db:migrate   # prisma migrate deploy
npm run db:seed      # demo users, accounts and random transactions (once)
npm run start:prod
```


## GraphQL

Endpoint: `/graphql`. Amounts are decimal strings with two decimals
(`"10.50"`); account numbers are 14-digit strings.

```graphql
query {
  user(name: "Alice") {
    name
    accounts {
      accountNumber
      currency
      balance
      available
      transactions { amount createdAt }
    }
    monthlyStats { month currency income expense count }
  }
}
```

`user(name:)` matches the name case-insensitively as a substring; an
exact match wins, several partial matches are an error, no match is `null`.
`monthlyStats` has one row per UTC month and currency.

```graphql
mutation {
  deposit(input: { accountNumber: "10000000000000", amount: "100.00" }) { id status amount }
  withdraw(input: { accountNumber: "10000000000000", amount: "20.00" }) { id status amount }
  transfer(input: { fromAccountNumber: "10000000000000", toAccountNumber: "10000000000004", amount: "5.00" }) { id status amount }
}
```

A rejected withdrawal or transfer returns an error with `statusCode`,
`summary` and `details` in `extensions` and is stored with status `failed`.
