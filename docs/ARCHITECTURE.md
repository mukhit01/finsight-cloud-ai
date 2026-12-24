# Architecture

FinSight is a serverless web app on AWS. CloudFront serves both a React page and
an HTTP API from one address. Three Lambda functions handle the API, DynamoDB
stores transactions, and Google Gemini writes the AI insights.

This document describes what is in the repository and deployed in `us-east-1`.
Resource names use the default project name, `finsight-demo`.

- [Overview](#overview)
- [AWS services](#aws-services)
- [Network](#network)
- [Compute, API and database](#compute-api-and-database)
- [Page delivery](#page-delivery)
- [Gemini integration](#gemini-integration)
- [Data flow](#data-flow)
- [Main design decisions](#main-design-decisions)

Related documents: [Technical documentation](TECHNICAL_DOCUMENTATION.md),
[Security](SECURITY.md), [Deployment guide](DEPLOYMENT_GUIDE.md).

## Overview

```mermaid
flowchart LR
  browser([Browser])
  gemini[Google Gemini API]

  subgraph aws [AWS]
    cf[CloudFront]
    s3[(S3 bucket, private)]
    apigw[API Gateway HTTP API]
    tx[Transactions Lambda]
    summary[Summary Lambda]
    analyze[Analyze Lambda]
    ddb[(DynamoDB)]
    ssm[SSM Parameter Store]
    cw[CloudWatch]
    sns[SNS]
  end

  email([Alert email])
  browser -->|HTTPS| cf
  cf -->|"/* with OAC"| s3
  cf -->|"/api/*"| apigw
  apigw --> tx
  apigw --> summary
  apigw --> analyze
  tx --> ddb
  summary --> ddb
  analyze --> ddb
  analyze -->|Gemini key| ssm
  analyze -->|totals only| gemini
  tx -.->|logs| cw
  summary -.->|logs| cw
  analyze -.->|logs| cw
  apigw -.->|access logs| cw
  cw -->|alarms| sns --> email
```

AWS Budgets isn't shown. It emails the same address about account costs, without
using SNS.

## AWS services

| Service                             | Role in FinSight                                      | Defined in                                     |
| ----------------------------------- | ----------------------------------------------------- | ---------------------------------------------- |
| Amazon CloudFront                   | One public HTTPS address for the page and the API     | [`frontend.tf`](../terraform/frontend.tf)      |
| Amazon S3                           | Private storage for the built page                    | [`frontend.tf`](../terraform/frontend.tf)      |
| Amazon API Gateway                  | HTTP API with five routes, throttling and access logs | [`api.tf`](../terraform/api.tf)                |
| AWS Lambda                          | Three Node.js functions                               | [`lambda.tf`](../terraform/lambda.tf)          |
| Amazon DynamoDB                     | One on-demand table for transactions                  | [`dynamodb.tf`](../terraform/dynamodb.tf)      |
| Amazon VPC                          | Private network for two functions                     | [`network.tf`](../terraform/network.tf)        |
| AWS IAM                             | One role for each function                            | [`iam.tf`](../terraform/iam.tf)                |
| AWS Systems Manager Parameter Store | The Gemini API key, as a SecureString                 | Created by hand; only its name is in Terraform |
| Amazon CloudWatch                   | Logs, six alarms and a dashboard                      | [`monitoring.tf`](../terraform/monitoring.tf)  |
| Amazon SNS                          | Alarm emails                                          | [`monitoring.tf`](../terraform/monitoring.tf)  |
| AWS Budgets                         | Emails about a monthly budget, $5 by default          | [`budget.tf`](../terraform/budget.tf)          |

There is no NAT gateway, EC2, RDS or ECS.

## Network

```mermaid
flowchart TB
  internet([Internet])

  subgraph vpc ["VPC finsight-demo, 10.42.0.0/16"]
    igw[Internet gateway]
    rtpub["Public route table<br/>0.0.0.0/0 to the internet gateway"]

    subgraph za [us-east-1a]
      puba["Public subnet<br/>10.42.0.0/24<br/>empty"]
      priva["Private subnet<br/>10.42.10.0/24"]
    end
    subgraph zb [us-east-1b]
      pubb["Public subnet<br/>10.42.1.0/24<br/>empty"]
      privb["Private subnet<br/>10.42.11.0/24"]
    end

    fns["Transactions and Summary Lambda<br/>security group finsight-demo-lambda"]
    rta["Private route table, us-east-1a"]
    rtb["Private route table, us-east-1b"]
    vpce["DynamoDB gateway endpoint"]
  end

  ddb[(DynamoDB table)]
  analyze["Analyze Lambda<br/>outside the VPC"]

  internet --- igw --- rtpub
  rtpub --- puba
  rtpub --- pubb
  fns --- priva
  fns --- privb
  priva --- rta
  privb --- rtb
  rta --> vpce
  rtb --> vpce
  vpce --> ddb
  analyze --> ddb
  analyze --> internet
```

### Subnets and route tables

| Subnet                | CIDR            | Route table                        | Routes besides `local`              |
| --------------------- | --------------- | ---------------------------------- | ----------------------------------- |
| Public, `us-east-1a`  | `10.42.0.0/24`  | `finsight-demo-public`             | `0.0.0.0/0` to the internet gateway |
| Public, `us-east-1b`  | `10.42.1.0/24`  | `finsight-demo-public`             | `0.0.0.0/0` to the internet gateway |
| Private, `us-east-1a` | `10.42.10.0/24` | `finsight-demo-private-us-east-1a` | DynamoDB through the endpoint       |
| Private, `us-east-1b` | `10.42.11.0/24` | `finsight-demo-private-us-east-1b` | DynamoDB through the endpoint       |

Terraform takes the first two available zones, leaving out zone ID `use1-az3`,
which Lambda can't use. The public subnets are part of the network layout, but
nothing runs in them.

### Security groups

| Group                    | Incoming | Outgoing                                 |
| ------------------------ | -------- | ---------------------------------------- |
| `finsight-demo-lambda`   | None     | TCP 443 to the DynamoDB prefix list only |
| Default group of the VPC | None     | None                                     |

Lambda functions aren't called through the VPC, so no incoming rule is needed.

### DynamoDB gateway endpoint

The endpoint (`aws_vpc_endpoint.dynamodb`) adds a route to DynamoDB to both private
route tables. Its policy allows only `Query`, `PutItem` and `DeleteItem`, and only
on this app's table.

### Logs from the private functions

The private subnets have no route to CloudWatch, and there is no CloudWatch Logs
endpoint. Logs still arrive, because the Lambda service delivers them outside the
function's own network. This was confirmed after the first deployment: entries from
both functions appeared in their log groups.

## Compute, API and database

| Function                     | Routes                                                   | Network         | Timeout | Memory |
| ---------------------------- | -------------------------------------------------------- | --------------- | ------- | ------ |
| `finsight-demo-transactions` | `GET`, `POST /transactions`, `DELETE /transactions/{id}` | Private subnets | 10 s    | 512 MB |
| `finsight-demo-summary`      | `GET /summary`                                           | Private subnets | 10 s    | 512 MB |
| `finsight-demo-analyze`      | `POST /analyze`                                          | Outside the VPC | 29 s    | 512 MB |

All three use the `nodejs24.x` runtime on `arm64`.

**API Gateway** has one stage, named `api`. CloudFront forwards `/api/summary`
unchanged, and API Gateway reads `api` as the stage and `/summary` as the route. No
path rewriting is needed. The stage also limits request rates:

| Routes          | Rate                                | Burst |
| --------------- | ----------------------------------- | ----- |
| `POST /analyze` | 0.1 a second (one every 10 seconds) | 2     |
| All others      | 20 a second                         | 100   |

**DynamoDB** has one table, `finsight-demo-transactions`, with partition key `userId`
and sort key `transactionId`, both strings. It is billed per request and has
point-in-time recovery turned on.

## Page delivery

CloudFront has two origins:

| Path            | Origin                  | Caching                         | Methods       |
| --------------- | ----------------------- | ------------------------------- | ------------- |
| `/api/*`        | API Gateway, HTTPS only | Off (`Managed-CachingDisabled`) | All           |
| Everything else | S3 bucket               | On (`Managed-CachingOptimized`) | `GET`, `HEAD` |

- **Origin Access Control (OAC).** CloudFront signs its requests to S3 with SigV4.
  The bucket policy accepts reads only from this distribution, so files can't be
  opened from S3 directly.
- **Page addresses.** The CloudFront function
  [`spa-router.js`](../terraform/spa-router.js) sends addresses without a file
  extension, such as `/budget`, to `index.html`. It isn't attached to `/api/*`.
- **No custom error pages.** They would also replace the API's own 404 replies.
- **Browser cache.** Files in `assets/` have a hash in their name and are cached for
  a year. Everything else is checked again on each visit.

## Gemini integration

The Analyze function calls Google's Interactions API. It runs outside the VPC,
because reaching the internet from a private subnet would need a NAT gateway.

- The function calculates every figure. Gemini only puts them into words.
- Gemini receives totals, category names, budget limits and month names. It never
  receives titles, notes, goal names or IDs.
- The key is read from Parameter Store when needed and kept in memory for 10
  minutes.

Details are in
[Technical documentation](TECHNICAL_DOCUMENTATION.md#gemini-integration).

## Data flow

### Saving a transaction

```mermaid
sequenceDiagram
  actor User
  participant Page as React page
  participant CF as CloudFront
  participant API as API Gateway
  participant Fn as Transactions Lambda
  participant DB as DynamoDB

  User->>Page: Fills in the form
  Page->>CF: POST /api/transactions
  CF->>API: Same path, not cached
  API->>Fn: Route "POST /transactions"
  Fn->>Fn: Validate every field
  alt Invalid
    Fn-->>Page: 400 with the field errors
  else Valid
    Fn->>DB: PutItem through the gateway endpoint
    DB-->>Fn: Previous item, if there was one
    Fn-->>Page: 201 created or 200 updated
    Page->>CF: GET /api/transactions
    CF-->>Page: The full, updated list
  end
```

### Running an AI analysis

```mermaid
sequenceDiagram
  actor User
  participant Page as React page
  participant API as CloudFront and API Gateway
  participant Fn as Analyze Lambda
  participant DB as DynamoDB
  participant SSM as Parameter Store
  participant AI as Gemini

  User->>Page: Presses "Analyze finances"
  Page->>API: POST /api/analyze with month, language and budgets
  API->>Fn: Route "POST /analyze"
  Fn->>DB: Query transactions
  alt No transactions that month
    Fn-->>Page: 422 nothing_to_analyze
  else Has transactions
    Fn->>Fn: Calculate and format the figures
    opt Key not in memory
      Fn->>SSM: GetParameter with decryption
      SSM-->>Fn: Gemini key
    end
    Fn->>AI: Figures, instruction and JSON schema
    AI-->>Fn: JSON reply
    Fn->>Fn: Check parts, language and advice
    Fn-->>Page: Summary, observations, three suggestions
  end
```

### Where data is kept

| Data               | Place                                      | Shared between visitors |
| ------------------ | ------------------------------------------ | ----------------------- |
| Transactions       | DynamoDB, under the fixed user `demo-user` | Yes                     |
| Budgets and goals  | The browser's `localStorage`               | No                      |
| Language and theme | The browser's `localStorage`               | No                      |
| AI analyses        | Not stored; shown until the page changes   | No                      |

## Main design decisions

| Decision                      | Reason                                               | Cost of the decision                                    |
| ----------------------------- | ---------------------------------------------------- | ------------------------------------------------------- |
| Analyze runs outside the VPC  | Reaches Gemini without a NAT gateway                 | It isn't isolated by the VPC                            |
| Gateway endpoint for DynamoDB | Private access with no hourly charge                 | Works only for DynamoDB and S3                          |
| One address for page and API  | No CORS and one URL to share                         | API Gateway's own address stays reachable too           |
| Figures calculated in code    | The same input always gives the same figures         | Gemini can't find patterns outside those figures        |
| No sign-in                    | Keeps the exam project focused on cloud architecture | Not suitable for real data; see [Security](SECURITY.md) |
