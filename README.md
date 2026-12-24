# FinSight: Cloud-Native AI Personal Finance Assistant

FinSight helps a person record income and expenses, keep to budgets, save towards
goals and understand where the money goes. It runs on serverless AWS services,
is deployed entirely with Terraform, and uses Google Gemini to explain a month's
finances in plain language.

**Live demo: https://d1yxxsgjxlqbt6.cloudfront.net**

> [!WARNING]
> This is a demonstration app. It has no sign-in, so every visitor sees, changes
> and deletes the same test records. It doesn't connect to real bank accounts.
> Never enter real personal or financial data.

![FinSight overview page](docs/images/Dashboard_Page_Preview.png)

## Features

- **Overview** of the balance, income, expenses and recent transactions.
- **Transactions:** add, edit, delete, search and filter by month, type, category
  and payment method.
- **Budgets:** monthly limits by category, with a warning when a limit is close or
  exceeded.
- **Goals:** targets, deadlines and contributions.
- **Analytics:** spending by category, savings rate and monthly trends.
- **AI insights:** a summary, key observations and three practical suggestions for
  the chosen month.
- **Three languages:** Russian, Kazakh and English, for the interface and the AI.
- **Demo data** that can be loaded and removed from the account menu.

| Transactions                                                    | Budgets                                                   |
| --------------------------------------------------------------- | --------------------------------------------------------- |
| ![Transactions page](docs/images/Transactions_Page_Preview.png) | ![Budgets page](docs/images/Budget_Page_Preview.png)      |
| **Goals**                                                       | **Analytics**                                             |
| ![Goals page](docs/images/Goals_Page_Preview.png)               | ![Analytics page](docs/images/Analytics_Page_Preview.png) |

The screenshots show made-up demo data.

## Technologies

| Part           | Used                                                                  |
| -------------- | --------------------------------------------------------------------- |
| Frontend       | React 19, TypeScript, Vite, Tailwind CSS, Radix UI, Recharts, i18next |
| Backend        | Node.js Lambda functions in TypeScript, AWS SDK v3, esbuild           |
| AI             | Google Gemini, through its Interactions API                           |
| Infrastructure | Terraform, AWS                                                        |
| Quality        | Vitest, ESLint, Prettier                                              |

## AWS architecture

```mermaid
flowchart LR
  user([Browser]) -- HTTPS --> cf[CloudFront]
  cf -- "/*" --> s3[(Private S3 bucket)]
  cf -- "/api/*" --> api[API Gateway<br/>HTTP API]
  subgraph vpc [VPC, private subnets in two zones]
    tx[Transactions Lambda]
    sum[Summary Lambda]
    ep{{DynamoDB<br/>gateway endpoint}}
  end
  api --> tx & sum
  api --> an[Analyze Lambda]
  tx & sum --> ep --> db[(DynamoDB)]
  an --> db
  an --> ssm[SSM Parameter Store]
  an --> gem[Google Gemini]
```

- The page and the API share one HTTPS address, so the browser needs no CORS.
- The Transactions and Summary functions have no route to the internet. They
  reach DynamoDB through a gateway endpoint, which has no hourly charge.
- The Analyze function runs outside the VPC, because it calls Gemini. This avoids
  a NAT gateway.

### Cloud services

| Service                             | Purpose                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------ |
| Amazon CloudFront                   | One public HTTPS address for the page and the API                        |
| Amazon S3                           | Private storage for the page's files, readable only by CloudFront        |
| Amazon API Gateway                  | HTTP API with five routes and throttling                                 |
| AWS Lambda                          | Three functions: Transactions, Summary and Analyze                       |
| Amazon DynamoDB                     | On-demand table with point-in-time recovery                              |
| Amazon VPC                          | Public and private subnets in two zones, and a DynamoDB gateway endpoint |
| AWS IAM                             | A separate least-privilege role for each function                        |
| AWS Systems Manager Parameter Store | The Gemini key as an encrypted SecureString                              |
| Amazon CloudWatch                   | Logs kept for 7 days, six alarms and a dashboard                         |
| Amazon SNS                          | Alarm emails                                                             |
| AWS Budgets                         | Emails about a $5 monthly budget                                         |

### API

| Route                           | Purpose                                   |
| ------------------------------- | ----------------------------------------- |
| `GET /api/transactions`         | List transactions                         |
| `POST /api/transactions`        | Create or replace a transaction           |
| `DELETE /api/transactions/{id}` | Delete a transaction                      |
| `GET /api/summary`              | Totals, categories and trends for a month |
| `POST /api/analyze`             | AI analysis of a month                    |

Details are in [backend/README.md](backend/README.md).

## Terraform

Everything on AWS except the Gemini key is described in [`terraform/`](terraform),
with one file for each area: network, database, IAM, Lambda, API, frontend,
monitoring and budget. The first deployment created 72 resources in `us-east-1`.

- State files, saved plans and `terraform.tfvars` stay out of Git.
- `.terraform.lock.hcl` is in Git, so everyone gets the same provider versions.
- The Gemini key is created by hand. Terraform knows only its name, so the key
  never enters the state.

## Google Gemini

1. The Analyze function reads the month's transactions and calculates every figure
   itself. Gemini only describes them.
2. Gemini receives totals, category names and budget limits. It never receives
   transaction titles, notes, goal names or IDs.
3. The reply must match a JSON schema, be in the chosen language and contain three
   suggestions. Replies that suggest financial products are refused.
4. Quota errors, timeouts and unusable replies each show their own message, with a
   button to try again.

The model is set with `GEMINI_MODEL` and is `gemini-helium` by default. The key is
never sent to the browser.

## Run locally

You need [Node.js](https://nodejs.org) 22.12 or later in the 22 series, 24, or 26
and later. An AWS account isn't needed.

```bash
git clone https://github.com/mukhit01/finsight-cloud-ai.git
cd finsight-cloud-ai
npm ci
```

Start the API and the page in two terminals:

```bash
npm run dev:api
```

```bash
npm run dev
```

Open the address that the second command prints, normally http://localhost:5173.
Transactions are saved in `backend/data/`, which Git ignores.

**AI insights are optional.** To turn them on, create a key in
[Google AI Studio](https://aistudio.google.com/apikey), copy `backend/.env.example`
to `backend/.env`, set `GEMINI_API_KEY` there and restart `dev:api`.

### Checks

```bash
npm run lint
npm test
npm run build
npm run build:api
```

The tests use a local DynamoDB emulator and simulated Gemini replies, so they need
no accounts or keys.

## Deploy to AWS

You need Terraform 1.10 or later and the AWS CLI, signed in to your account. This
creates resources that may cost money.

1. In Parameter Store in `us-east-1`, create the SecureString
   `/finsight-demo/gemini-api-key` with your Gemini key.
2. Copy `terraform/terraform.tfvars.example` to `terraform/terraform.tfvars` and set
   `alert_email`.
3. Build the page and the functions:

   ```bash
   npm ci
   npm run build
   npm run build:api
   ```

4. Create a plan, read it, then apply it:

   ```bash
   cd terraform
   terraform init
   terraform plan -out=finsight.tfplan
   terraform apply finsight.tfplan
   ```

[terraform/README.md](terraform/README.md) covers the checks after deployment,
updates, limits and removal.

## Project structure

```
src/         React app: pages, components, translations and shared calculations
backend/     Lambda functions, local API and their tests
terraform/   AWS infrastructure
tests/       Frontend and calculation tests
docs/        Documentation and screenshots
```

## Documentation

| Document                                                   | Contents                                              |
| ---------------------------------------------------------- | ----------------------------------------------------- |
| [Architecture](docs/ARCHITECTURE.md)                       | AWS services, network and data flow, with diagrams    |
| [Technical documentation](docs/TECHNICAL_DOCUMENTATION.md) | Code, API, database, Terraform and permissions        |
| [Security](docs/SECURITY.md)                               | Protections, limitations and risks                    |
| [Deployment guide](docs/DEPLOYMENT_GUIDE.md)               | Deploying and updating the app                        |
| [Operations guide](docs/OPERATIONS_GUIDE.md)               | Monitoring, troubleshooting, state backup and removal |
| [Cost analysis](docs/COST_ANALYSIS.md)                     | Free limits, prices and estimates                     |
| [Demo script](docs/DEMO_SCRIPT.md)                         | A 10-minute presentation                              |
| [Exam checklist](docs/EXAM_CHECKLIST.md)                   | What is ready and what is left to check               |

## Limitations

- There is no sign-in, and all visitors share one set of transactions.
- Budgets and goals are kept only in the visitor's own browser.
- API limits are shared too, so one busy visitor can slow the app for others.
- AI text can contain mistakes and isn't financial advice.

## Credits and license

FinSight started from
[finsight-dashboard](https://github.com/Yashkamal-dev/finsight-dashboard) by
Yashkamal, whose commits are kept in this repository's history. This version
redesigns the interface and adds the three languages, the backend, the AI analysis
and the AWS infrastructure.

The original project is under the MIT License. Its copyright notice is kept in
[LICENSE](LICENSE).
