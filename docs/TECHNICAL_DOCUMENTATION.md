# Technical documentation

How FinSight's code and infrastructure work. For the overall picture, start with
[Architecture](ARCHITECTURE.md).

- [Repository layout](#repository-layout)
- [Frontend](#frontend)
- [Backend](#backend)
- [API](#api)
- [Validation](#validation)
- [Error handling](#error-handling)
- [DynamoDB](#dynamodb)
- [Gemini integration](#gemini-integration)
- [Terraform](#terraform)
- [IAM](#iam)
- [Monitoring](#monitoring)
- [Tests](#tests)

## Repository layout

| Path                                                       | Contents                                                          |
| ---------------------------------------------------------- | ----------------------------------------------------------------- |
| [`src/`](../src)                                           | React app, translations, and calculations shared with the backend |
| [`backend/src/`](../backend/src)                           | API code: handlers, validation, storage and AI analysis           |
| [`backend/tests/`](../backend/tests), [`tests/`](../tests) | Backend and frontend tests                                        |
| [`terraform/`](../terraform)                               | AWS infrastructure                                                |

The project is written in TypeScript. The backend imports types, categories, date
and money functions from `src/`, so the page and the API always calculate the same
figures.

## Frontend

A single-page app built with React 19, Vite, Tailwind CSS and React Router.

| Address         | Page                      | File                                                |
| --------------- | ------------------------- | --------------------------------------------------- |
| `/`             | Dashboard                 | [`Dashboard.tsx`](../src/pages/Dashboard.tsx)       |
| `/transactions` | Transactions              | [`Transactions.tsx`](../src/pages/Transactions.tsx) |
| `/budget`       | Budgets                   | [`Budget.tsx`](../src/pages/Budget.tsx)             |
| `/goals`        | Goals                     | [`Goals.tsx`](../src/pages/Goals.tsx)               |
| `/analytics`    | Analytics and AI insights | [`Analytics.tsx`](../src/pages/Analytics.tsx)       |
| Anything else   | Not found                 | [`NotFound.tsx`](../src/pages/NotFound.tsx)         |

### Layers

```mermaid
flowchart TB
  pages["Pages and components<br/>src/pages, src/components"]
  store["FinanceProvider<br/>src/context"]
  actions["Multi-step actions<br/>services/financeActions.ts"]
  service["FinanceService interface<br/>services/financeService.ts"]
  remote["apiFinanceService<br/>transactions"]
  local["localFinanceService<br/>budgets and goals"]
  client["apiClient.ts"]
  insights["insightsService.ts"]
  api([API])
  ls[(localStorage)]

  pages --> store
  store --> actions --> service
  store --> service
  service --> remote --> client --> api
  service --> local --> ls
  pages --> insights --> client
```

- **State.** `FinanceProvider` loads all records once and shares them with every
  page. After each change it loads them again, even if the change failed, so the
  page shows what was really saved.
- **Storage.** Pages depend only on the `FinanceService` interface. Setting
  `VITE_DATA_SOURCE=local` keeps transactions in the browser as well, so the page
  runs without a backend. AI insights are then off.
- **Goal contributions** are saved as transactions of type `Goal`. If the goal can't
  be updated afterwards, the transaction is deleted again.
- **Demo data** is sent five requests at a time, to stay within the API's limits.

### Languages

The interface is in Russian (default), Kazakh and English, with texts in
[`src/locales/`](../src/locales). The choice is kept in `localStorage`. Dates,
amounts and percentages follow the chosen language. Amounts are in Kazakhstani
tenge (KZT).

### Build settings

These are read when the page is built and are visible to anyone, so they must never
hold a secret. See [`.env.example`](../.env.example).

| Variable            | Meaning                                                               | Default |
| ------------------- | --------------------------------------------------------------------- | ------- |
| `VITE_DATA_SOURCE`  | `local` keeps transactions in the browser; anything else uses the API | API     |
| `VITE_API_BASE_URL` | Address of the API                                                    | `/api`  |

## Backend

### Lambda functions

| Function     | Entry point                                                       | Handler                                                                               |
| ------------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Transactions | [`lambda/transactions.ts`](../backend/src/lambda/transactions.ts) | `createTransactionsHandler` in [`handlers.ts`](../backend/src/handlers.ts)            |
| Summary      | [`lambda/summary.ts`](../backend/src/lambda/summary.ts)           | `createSummaryHandler` in [`handlers.ts`](../backend/src/handlers.ts)                 |
| Analyze      | [`lambda/analyze.ts`](../backend/src/lambda/analyze.ts)           | `createAnalyzeHandler` in [`analysis/handler.ts`](../backend/src/analysis/handler.ts) |

Handlers receive their storage as a parameter, through the `TransactionRepository`
interface in [`repository.ts`](../backend/src/repository.ts):

| Implementation                                       | Used for                                             |
| ---------------------------------------------------- | ---------------------------------------------------- |
| [`dynamo.ts`](../backend/src/repositories/dynamo.ts) | AWS                                                  |
| [`file.ts`](../backend/src/repositories/file.ts)     | Local development (`backend/data/transactions.json`) |
| [`memory.ts`](../backend/src/repositories/memory.ts) | Tests                                                |

For local development, [`local/server.ts`](../backend/src/local/server.ts) stands in
for API Gateway and calls the same handlers.

[`build.mjs`](../backend/build.mjs) uses esbuild to bundle each function with its
dependencies into `backend/dist/lambda/<function>/index.mjs`. Terraform zips each
file.

### Environment variables

| Variable                       | Functions             | Value                                                          |
| ------------------------------ | --------------------- | -------------------------------------------------------------- |
| `TABLE_NAME`                   | All                   | `finsight-demo-transactions`                                   |
| `GEMINI_KEY_PARAMETER`         | Analyze               | `/finsight-demo/gemini-api-key`, the name and not the key      |
| `GEMINI_MODEL`                 | Analyze               | `gemini-helium`                                                |
| `AWS_ACCOUNT_ID_ENDPOINT_MODE` | Transactions, Summary | `disabled`, which keeps the SDK on DynamoDB's regional address |

`GEMINI_API_KEY` is used only by the local API, from `backend/.env`.

## API

The base address is `https://<cloudfront-domain>/api`. Requests and replies are
JSON. No route needs authorization.

| Method and path              | Success                                        | Errors from the function                    |
| ---------------------------- | ---------------------------------------------- | ------------------------------------------- |
| `GET /transactions`          | 200 `{ transactions }`, newest first           | 500                                         |
| `POST /transactions`         | 201 created or 200 replaced, `{ transaction }` | 400, 413, 415, 500                          |
| `DELETE /transactions/{id}`  | 204, no body                                   | 400, 404, 500                               |
| `GET /summary?month=YYYY-MM` | 200, a `Summary`                               | 400, 500                                    |
| `POST /analyze`              | 200, an `Analysis`                             | 400, 413, 415, 422, 429, 500, 502, 503, 504 |

API Gateway can also answer by itself: 404 for an unknown route and 429 when a
rate limit is reached. Every reply from the functions has `cache-control: no-store`.

### `POST /transactions`

Creates a transaction, or replaces the one with the same `id`. This is also how
transactions are edited. If `id` and `createdAt` are both left out, the server sets
them.

```json
{
  "type": "Expense",
  "amount": 5000,
  "category": "food",
  "title": "Groceries",
  "paymentMethod": "card",
  "date": "2026-12-20"
}
```

### `GET /summary`

Without `month`, it uses the current month in the `Asia/Almaty` time zone. The reply
contains:

| Field                | Contents                                                                 |
| -------------------- | ------------------------------------------------------------------------ |
| `month`, `currency`  | The month described, and `KZT`                                           |
| `totals`             | Income, expenses, goal savings, balance and savings rate for all records |
| `monthly`            | The same kind of figures for the month                                   |
| `expensesByCategory` | Amount and share of each category, largest first                         |
| `comparison`         | Income, expenses and net compared with the previous month                |
| `months`             | The last six months, oldest first                                        |

The page doesn't call this route. It calculates the same figures from the
transactions it has already loaded, using the same functions.

### `POST /analyze`

```json
{
  "month": "2026-12",
  "language": "en",
  "budgets": [{ "category": "food", "limit": 125000 }]
}
```

`budgets` is optional. The page sends that month's limits, because budgets are
stored only in the browser. The reply:

```json
{
  "month": "2026-12",
  "language": "en",
  "summary": "...",
  "observations": [
    { "topic": "categories", "text": "..." },
    { "topic": "changes", "text": "..." },
    { "topic": "savings", "text": "..." },
    { "topic": "budget", "text": "..." }
  ],
  "recommendations": ["...", "...", "..."]
}
```

The `budget` observation is present only when limits were sent.

## Validation

The server checks everything a client sends, in
[`validation.ts`](../backend/src/validation.ts), and keeps only known fields.

| Field           | Rule                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| `id`            | 1 to 100 letters, digits, dots, hyphens or underscores                                  |
| `createdAt`     | UTC timestamp; required when `id` is sent                                               |
| `type`          | `Income`, `Expense` or `Goal`                                                           |
| `amount`        | Above 0, up to 1,000,000,000,000, with at most 2 decimals                               |
| `title`         | 1 to 200 characters after trimming                                                      |
| `titleKey`      | Optional, up to 40 letters; used to translate demo records                              |
| `note`          | Optional, up to 1,000 characters                                                        |
| `date`          | A real date, `YYYY-MM-DD`                                                               |
| `category`      | One of the categories for the type, from [`categories.ts`](../src/config/categories.ts) |
| `paymentMethod` | `card`, `mobile`, `bank` or `cash`; `Balance` for `Goal`                                |
| `goalId`        | Required for `Goal`, not allowed otherwise                                              |
| `month`         | A real month, `YYYY-MM`                                                                 |
| `language`      | `ru`, `kk` or `en`                                                                      |
| `budgets`       | Known expense categories, each once, with a valid limit                                 |

A body must be sent as `application/json` and be no larger than 10,000 bytes.

## Error handling

Errors from the functions have one shape. `fields` appears only for validation
errors.

```json
{
  "error": {
    "code": "invalid_transaction",
    "message": "Some fields are missing or invalid.",
    "fields": { "amount": "Must be a number above 0 ..." }
  }
}
```

| Status | Codes                                                                                   |
| ------ | --------------------------------------------------------------------------------------- |
| 400    | `invalid_transaction`, `invalid_id`, `invalid_month`, `invalid_request`, `invalid_json` |
| 404    | `transaction_not_found`, `route_not_found`                                              |
| 413    | `body_too_large`                                                                        |
| 415    | `unsupported_media_type`                                                                |
| 422    | `nothing_to_analyze`                                                                    |
| 429    | `ai_quota`                                                                              |
| 500    | `internal`                                                                              |
| 502    | `ai_unavailable`, `ai_invalid`                                                          |
| 503    | `ai_not_configured`                                                                     |
| 504    | `ai_timeout`                                                                            |

- **Server.** Expected problems are thrown as `HttpError`. Anything else is written
  to the log, and the caller learns only that something went wrong. See
  [`http.ts`](../backend/src/http.ts).
- **Page.** [`apiClient.ts`](../src/services/apiClient.ts) turns each failure into a
  `ServiceError` with a translated message. AI failures have messages of their own
  and a button to try again.
- **Deleting twice.** The page treats a 404 on delete as success, because the record
  is already gone.

### Time limits

The outside call has the shortest limit, so the function can still explain a failure
before anything around it gives up.

| Limit                           | Transactions and Summary                | Analyze      |
| ------------------------------- | --------------------------------------- | ------------ |
| Outside call                    | DynamoDB: 1 s to connect, 3 s to answer | Gemini: 22 s |
| Lambda function                 | 10 s                                    | 29 s         |
| API Gateway                     | 30 s                                    | 30 s         |
| CloudFront, waiting for the API | 30 s                                    | 30 s         |
| Page                            | 15 s                                    | 30 s         |

## DynamoDB

Table `finsight-demo-transactions`:

| Attribute                                                                                                 | Role                                                                                                                    |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `userId` (string)                                                                                         | Partition key. Always `demo-user`; it is fixed in [`config.ts`](../backend/src/config.ts) and never read from a request |
| `transactionId` (string)                                                                                  | Sort key; the transaction's `id`                                                                                        |
| `type`, `amount`, `category`, `title`, `titleKey`, `note`, `paymentMethod`, `date`, `createdAt`, `goalId` | The transaction                                                                                                         |

| Operation         | DynamoDB action                                                         |
| ----------------- | ----------------------------------------------------------------------- |
| List              | `Query` on `userId`, strongly consistent, reading every page of results |
| Create or replace | `PutItem`; the returned old item tells which it was                     |
| Delete            | `DeleteItem`; the returned old item tells whether it existed            |

There are no secondary indexes. Every list, summary and analysis reads all
transactions of the user, which suits a demo but would become slow and more costly
with many records.

## Gemini integration

The code is in [`backend/src/analysis/`](../backend/src/analysis).

| File         | Task                                                                |
| ------------ | ------------------------------------------------------------------- |
| `facts.ts`   | Calculates the figures and formats them in the chosen language      |
| `prompt.ts`  | The instruction and the JSON schema for the reply                   |
| `gemini.ts`  | Sends the request and sorts failures into types                     |
| `reply.ts`   | Checks the reply                                                    |
| `apiKey.ts`  | Reads the key from Parameter Store, or from the environment locally |
| `handler.ts` | Connects these to `POST /analyze`                                   |

**Request.** One `POST` to
`https://generativelanguage.googleapis.com/v1beta/interactions` with the model from
`GEMINI_MODEL`, a low thinking level, a JSON schema and `store: false`, which asks
Google not to store the interaction. The key is sent in the `x-goog-api-key` header.
There are no automatic retries, because each request uses quota.

**What Gemini receives.** Totals, category names, budget limits, month names,
comparisons with the previous month, and flags such as whether the month is over. A
change is marked as significant when it is at least 20% of the earlier amount and at
least 5% of the month's expenses.

**Checks on the reply.** It is refused with `ai_invalid` when:

- it is incomplete or isn't valid JSON;
- a part is missing, empty or longer than 900 characters;
- there aren't exactly three different recommendations;
- it isn't in the chosen language, judged by its alphabet and Kazakh letters;
- a recommendation contains a word for a financial product, such as a loan or
  investment.

These checks don't compare the figures in the text with the real ones. The
instruction tells Gemini to copy figures exactly, and the page asks people to check
them against the charts.

## Terraform

Terraform 1.10 or later, with the `hashicorp/aws` (6.x) and `hashicorp/archive` (2.x)
providers. Exact versions are in
[`.terraform.lock.hcl`](../terraform/.terraform.lock.hcl). The configuration is a
single root module with local state.

| File                                          | Contents                                        | Resources |
| --------------------------------------------- | ----------------------------------------------- | --------- |
| [`network.tf`](../terraform/network.tf)       | VPC, subnets, routes, endpoint, security groups | 18        |
| [`dynamodb.tf`](../terraform/dynamodb.tf)     | Table                                           | 1         |
| [`lambda.tf`](../terraform/lambda.tf)         | Functions and their zip files                   | 3         |
| [`iam.tf`](../terraform/iam.tf)               | Roles and policies                              | 6         |
| [`api.tf`](../terraform/api.tf)               | HTTP API, routes, stage, permissions            | 15        |
| [`frontend.tf`](../terraform/frontend.tf)     | Bucket, page files, CloudFront                  | 15        |
| [`monitoring.tf`](../terraform/monitoring.tf) | Logs, alarms, dashboard, SNS                    | 13        |
| [`budget.tf`](../terraform/budget.tf)         | Monthly budget                                  | 1         |

That makes 72 resources. The number includes one for each page file, so it can
change with a new build. `versions.tf`, `providers.tf`, `variables.tf` and
`outputs.tf` create nothing.

The variables are listed in the
[Deployment guide](DEPLOYMENT_GUIDE.md#5-set-the-terraform-variables).

### Outputs

| Output                       | Value                                |
| ---------------------------- | ------------------------------------ |
| `app_url`                    | Public address of the app            |
| `api_url`                    | The API through CloudFront           |
| `api_gateway_url`            | The API at API Gateway's own address |
| `cloudfront_distribution_id` | CloudFront distribution              |
| `frontend_bucket`            | S3 bucket                            |
| `table_name`                 | DynamoDB table                       |
| `function_names`             | Lambda functions                     |
| `gemini_key_parameter`       | Name of the SSM parameter            |
| `vpc_id`                     | VPC                                  |
| `dashboard_url`              | CloudWatch dashboard                 |

## IAM

Each function has its own role with one inline policy.

| Permission                                                       | Transactions | Summary | Analyze |
| ---------------------------------------------------------------- | :----------: | :-----: | :-----: |
| `dynamodb:Query` on the table                                    |     Yes      |   Yes   |   Yes   |
| `dynamodb:PutItem`, `dynamodb:DeleteItem` on the table           |     Yes      |         |         |
| `ssm:GetParameter` on the one Gemini parameter                   |              |         |   Yes   |
| `logs:CreateLogStream`, `logs:PutLogEvents` on its own log group |     Yes      |   Yes   |   Yes   |
| EC2 network interface actions on `*`                             |     Yes      |   Yes   |         |

The Lambda service needs the EC2 actions to attach a function to the VPC. A `Deny`
statement stops the function's own code from using them.

API Gateway may call each function only for that function's own routes
(`aws_lambda_permission.api`). [Security](SECURITY.md) covers the reasons and the
remaining risks.

## Monitoring

Log groups keep entries for 7 days: one for each function
(`/aws/lambda/finsight-demo-*`) and one for API access
(`/aws/apigateway/finsight-demo`).

| Alarm                                                                                               | Fires when                                           |
| --------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `finsight-demo-transactions-errors`, `finsight-demo-summary-errors`, `finsight-demo-analyze-errors` | The function crashes or times out once in 5 minutes  |
| `finsight-demo-throttles`                                                                           | Lambda refuses any call because too many run at once |
| `finsight-demo-api-5xx`                                                                             | The API returns 5 or more server errors in 5 minutes |
| `finsight-demo-api-traffic`                                                                         | The API receives 5,000 or more requests in an hour   |

A failed Gemini call is answered by the code, so it counts towards
`finsight-demo-api-5xx` and not towards the function's errors.

## Tests

`npm test` runs the Vitest tests in `tests/` and `backend/tests/`. DynamoDB is
emulated with `dynalite`, and Gemini's replies are simulated, so no account or key
is needed. The tests include checks that transaction text never reaches Gemini and
that the key is never logged.
