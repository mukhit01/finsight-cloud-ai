# FinSight API

Three Lambda functions behind one API Gateway HTTP API, with one DynamoDB table.
It is deployed on AWS; see the [deployment guide](../docs/DEPLOYMENT_GUIDE.md). The
same code runs on your computer for development.

```
src/handlers.ts           Routes. The same code runs locally and in Lambda
src/validation.ts         Checks everything a client sends
src/summary.ts            Totals, built on the interface's own src/utils/finance.ts
src/analysis/             AI analysis: facts, prompt, Gemini client, checks, key
src/repository.ts         What a store must be able to do
src/repositories/         memory (tests), file (local), dynamo (AWS)
src/local/                Stands in for API Gateway on this computer
src/lambda/               Lambda entry points
```

## Run it locally

Use two terminals, in the project root:

```
npm run dev:api
npm run dev
```

The API listens on http://localhost:3001/api, and the interface forwards `/api`
to it. Records are kept in `backend/data/transactions.json`. Restart `dev:api`
after changing backend code.

### Turn on the AI analysis

1. Create a key at https://aistudio.google.com/apikey.
2. Copy `backend/.env.example` to `backend/.env`, which Git ignores.
3. Put the key after `GEMINI_API_KEY=` and restart `dev:api`.

Never put the key in a `VITE_` variable: those are built into the public page.

## Routes

| Route                        | Success                                           | Errors                       |
| ---------------------------- | ------------------------------------------------- | ---------------------------- |
| `GET /transactions`          | 200 `{ transactions }`, newest first              |                              |
| `POST /transactions`         | 201 created or 200 updated, `{ transaction }`     | 400, 413, 415                |
| `DELETE /transactions/{id}`  | 204                                               | 400, 404                     |
| `GET /summary?month=YYYY-MM` | 200, see `Summary` in `src/summary.ts`            | 400                          |
| `POST /analyze`              | 200, see `Analysis` in `../src/types/analysis.ts` | 400, 422, 429, 502, 503, 504 |

`POST /transactions` replaces the transaction with the same `id`, or creates it if there is
none. Without `id` and `createdAt`, the server sets both. `month` defaults to
the current month in Kazakhstan.

Errors look like `{ "error": { "code", "message", "fields" } }`. The interface
shows its own translated message, chosen by status code.

## AI analysis

`POST /analyze` takes `{ "month", "language", "budgets" }`. The language is `ru`,
`kk` or `en`. Budgets are `{ category, limit }` and come from the browser, because
they are stored there.

- The backend calculates every figure. Gemini only describes them.
- Gemini receives totals, category names and limits. It never receives titles,
  notes, goal names, IDs or exact dates. Requests are sent with `store: false`.
- The answer is refused if a part is missing, if it is in the wrong language, or
  if a suggestion mentions a financial product.
- Failed requests are not repeated automatically, because each uses up quota.

| Code                 | Status | Cause                                                |
| -------------------- | ------ | ---------------------------------------------------- |
| `nothing_to_analyze` | 422    | The month has no transactions                        |
| `ai_quota`           | 429    | Gemini's request limit was reached                   |
| `ai_invalid`         | 502    | The answer failed a check                            |
| `ai_unavailable`     | 502    | Gemini failed or couldn't be reached                 |
| `ai_not_configured`  | 503    | The key is missing or wrong, or the model is unknown |
| `ai_timeout`         | 504    | No answer within 22 seconds                          |

## Settings

| Variable               | Where               | Meaning                                    |
| ---------------------- | ------------------- | ------------------------------------------ |
| `GEMINI_API_KEY`       | `backend/.env` only | The key. Never set it on a Lambda function |
| `GEMINI_MODEL`         | both, optional      | Default `gemini-helium`                    |
| `GEMINI_KEY_PARAMETER` | analyze function    | Name of the SSM parameter with the key     |
| `TABLE_NAME`           | all functions       | Name of the DynamoDB table                 |

## For deployment

- `npm run build:api` writes one folder per function to `backend/dist/lambda`:
  `transactions`, `summary` and `analyze`. Each holds `index.mjs`; the handler is
  `index.handler`.
- Table: on-demand, partition key `userId` (string), sort key `transactionId`
  (string). Functions read its name from `TABLE_NAME`.
- Permissions: the transactions function needs `dynamodb:Query`, `PutItem` and
  `DeleteItem` on the table. The summary function needs only `Query`.
  The analyze function needs `Query`, and `ssm:GetParameter` on that one
  parameter.
- Create the key as an SSM SecureString by hand, outside Terraform, so it never
  enters the Terraform state.
- Give the analyze function a 29-second timeout and strict throttling: it is
  public, and every request uses up Gemini quota.
- Use payload format 2.0 and name the API stage `api`, so CloudFront can forward
  `/api/*` without rewriting paths.
- Don't turn 404 responses into `index.html` with a CloudFront custom error
  page: it would also replace the API's own 404 responses.

## Limits of this version

There is no sign-in: everyone who opens the app shares one account, so use only
made-up data. Budgets and goals stay in each browser.
