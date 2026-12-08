# Wallet

Backend for a wallet: NestJS + Prisma + GraphQL + Docker.

The full task description is provided separately. You are responsible for
everything in your final repository, including what came with this template.

Before submitting, answer every `<!-- OWNER: ... -->` block in
[`DECISIONS.md`](DECISIONS.md) yourself, in your own words.

## Getting started

```bash
cp .env.example .env
docker compose up -d --build --wait     # db, migrations, 2 app replicas, nginx
docker compose exec app npm run db:seed # demo data (runs once)
```

The API is at `http://localhost:3000/graphql` (`APP_PORT` in `.env`).

| Service   | What it does                           | Reachable from                                           |
| --------- | -------------------------------------- | -------------------------------------------------------- |
| `nginx`   | entry point, balances the app replicas | anywhere, port `APP_PORT`                                |
| `app`     | the backend, 2 replicas                | the compose network only                                 |
| `migrate` | `prisma migrate deploy`, then exits    | —                                                        |
| `db`      | PostgreSQL                             | the compose network; this machine on `127.0.0.1:DB_PORT` |

`docker-compose.override.yml` holds the local-only part (the database port
on `127.0.0.1`); `docker compose` applies it automatically. Tools run on the
host (`npx prisma studio`, `psql`) use `DATABASE_URL` from `.env`.

```bash
docker compose logs -f app   # backend logs
docker compose down          # stop, keep the database volume
docker compose down -v       # stop and delete the database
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
      transactions {
        amount
        createdAt
      }
    }
    monthlyStats {
      month
      currency
      income
      expense
      count
    }
  }
}
```

`user(name:)` matches the name case-insensitively as a substring; an
exact match wins, several partial matches are an error, no match is `null`.
`monthlyStats` has one row per UTC month and currency.

```graphql
mutation {
  deposit(input: { accountNumber: "10000000000000", amount: "100.00" }) {
    id
    status
    amount
  }
  withdraw(input: { accountNumber: "10000000000000", amount: "20.00" }) {
    id
    status
    amount
  }
  transfer(
    input: {
      fromAccountNumber: "10000000000000"
      toAccountNumber: "10000000000004"
      amount: "5.00"
    }
  ) {
    id
    status
    amount
  }
}
```

A rejected withdrawal or transfer returns an error with `statusCode`,
`summary` and `details` in `extensions` and is stored with status `failed`.

Example response to the `user` query above (seeded data):

```json
{
  "data": {
    "user": {
      "name": "Alice",
      "accounts": [
        {
          "currency": "USD",
          "balance": "643.84",
          "available": "643.84",
          "transactions": [
            {
              "amount": "20.50",
              "createdAt": "2026-12-08T15:18:15.990Z"
            },
            {
              "amount": "5.00",
              "createdAt": "2026-12-08T15:18:07.658Z"
            }
          ]
        },
        {
          "currency": "USD",
          "balance": "8510.16",
          "available": "8510.16",
          "transactions": [
            {
              "amount": "256.49",
              "createdAt": "2026-12-08T08:13:10.300Z"
            },
            {
              "amount": "373.85",
              "createdAt": "2026-12-04T19:09:54.135Z"
            }
          ]
        },
        {
          "currency": "EUR",
          "balance": "6996.98",
          "available": "6996.98",
          "transactions": [
            {
              "amount": "583.07",
              "createdAt": "2026-12-05T21:27:20.533Z"
            },
            {
              "amount": "62.26",
              "createdAt": "2026-11-30T16:36:43.241Z"
            },
            {
              "amount": "90.57",
              "createdAt": "2026-11-22T23:15:15.124Z"
            }
          ]
        },
        {
          "currency": "GBP",
          "balance": "4793.66",
          "available": "4793.66",
          "transactions": [
            {
              "amount": "134.85",
              "createdAt": "2026-12-02T17:41:06.576Z"
            },
            {
              "amount": "391.41",
              "createdAt": "2026-11-25T19:08:15.350Z"
            },
            {
              "amount": "553.68",
              "createdAt": "2026-11-15T12:22:22.254Z"
            }
          ]
        }
      ],
      "monthlyStats": [
        {
          "month": "2026-06",
          "income": "1317.11",
          "expense": "62.14",
          "count": 3
        },
        {
          "month": "2026-06",
          "income": "2301.86",
          "expense": "0.00",
          "count": 1
        },
        {
          "month": "2026-06",
          "income": "4891.96",
          "expense": "365.01",
          "count": 5
        },
        {
          "month": "2026-07",
          "income": "1197.87",
          "expense": "234.30",
          "count": 8
        }
      ]
    }
  }
}
```
