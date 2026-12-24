# Security

> [!WARNING]
> FinSight is a public demonstration without sign-in. Anyone with the address can
> read, change and delete its records. Use made-up data only.

- [What is protected](#what-is-protected)
- [IAM least privilege](#iam-least-privilege)
- [Gemini API key](#gemini-api-key)
- [S3 and CloudFront](#s3-and-cloudfront)
- [Network isolation](#network-isolation)
- [Input, output and logs](#input-output-and-logs)
- [Data sent to Google](#data-sent-to-google)
- [Known limitations and risks](#known-limitations-and-risks)
- [Before production](#before-production)

Related documents: [Architecture](ARCHITECTURE.md),
[Technical documentation](TECHNICAL_DOCUMENTATION.md).

## What is protected

| Asset                      | Protection now                                         | Status               |
| -------------------------- | ------------------------------------------------------ | -------------------- |
| Gemini API key             | Encrypted in Parameter Store; readable by one function | Protected            |
| AWS resources              | A separate limited role for each function              | Protected            |
| Page files                 | Private bucket, written only through AWS credentials   | Protected            |
| Transactions               | Validation and rate limits only                        | **Open to everyone** |
| Gemini quota and AWS costs | Rate limits, alarms and budget emails                  | **Partly protected** |

## IAM least privilege

Each function has its own role, defined in [`iam.tf`](../terraform/iam.tf).

- **Transactions:** `Query`, `PutItem` and `DeleteItem` on the one table.
- **Summary:** `Query` on the table.
- **Analyze:** `Query` on the table and `ssm:GetParameter` on exactly one parameter.
- **All:** writing to their own log group.

No function can scan or delete the table, read other parameters or change
permissions. Before deployment, the AWS policy simulator confirmed the allowed
actions and refused `Scan`, `DeleteTable`, `PutParameter` and reading another
parameter.

**One exception.** The two functions in the VPC have EC2 network interface
permissions on `*`, which the Lambda service needs to attach them to the VPC. A
`Deny` statement with the condition `lambda:SourceFunctionArn` blocks the functions'
own code from using any EC2 action.

## Gemini API key

- It is stored in Parameter Store as the SecureString
  `/finsight-demo/gemini-api-key`, encrypted with the AWS managed key
  `alias/aws/ssm`.
- It is created by hand. Terraform knows only its name, so the key isn't in the
  code, the variables, the plan or the state.
- The Analyze function reads it when needed and keeps it in memory for 10 minutes.
- It is sent to Google in a header, not in the address.
- Error handling never logs it or returns it. Tests check this.
- For local development it is in `backend/.env`, which Git ignores.

Anyone with administrator access to the AWS account can still read it.

## S3 and CloudFront

- All four settings that block public access are on, and access control lists are
  off.
- The bucket policy allows only `s3:GetObject`, only for the CloudFront service, and
  only for this distribution (`AWS:SourceArn`).
- CloudFront signs its requests with Origin Access Control.
- After deployment, opening `index.html` directly from S3 returned 403.
- HTTP requests for the page are redirected to HTTPS. The API accepts only HTTPS.
- Files are encrypted at rest with S3 managed keys (AES-256).
- The managed policy `Managed-SecurityHeadersPolicy` adds `Strict-Transport-Security`,
  `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy`. It doesn't
  include a `Content-Security-Policy`.

## Network isolation

- Transactions and Summary run in private subnets with no route to the internet.
- Their security group has no incoming rules. It allows outgoing traffic only to
  DynamoDB on port 443.
- The DynamoDB endpoint's policy allows three actions on this one table.
- The VPC's default security group has no rules.

Analyze runs outside the VPC, because it must reach Gemini. Its role is its main
protection. No VPC flow logs are kept.

## Input, output and logs

- The server checks every field and drops unknown ones. The user ID is fixed in the
  code and never read from a request.
- Request bodies are limited to 10,000 bytes.
- Unexpected errors return only a general message. Details go to the log.
- API access logs hold the time, request ID, route, status, latency and integration
  error. They don't hold IP addresses or request contents.
- Failed AI calls are logged with only their type and a short code.
- API replies have `cache-control: no-store`, so they aren't cached.
- React escapes text entered by visitors before showing it.

## Data sent to Google

Gemini receives totals, category names, budget limits and month names. It never
receives titles, notes, goal names, IDs, payment methods or exact dates.

Only known category names are passed on. Text typed by visitors can't reach Gemini,
which also prevents prompt injection through transaction titles.

Requests use `store: false`. According to
[Google's pricing page](https://ai.google.dev/gemini-api/docs/pricing), content sent
on the free tier may be used to improve Google's products.

## Known limitations and risks

### No sign-in and shared data

There are no accounts, sessions or roles. All visitors share the records of
`demo-user`. A visitor can:

- see everything others have entered;
- replace or delete any record;
- enter offensive or misleading text that others will see.

Budgets and goals aren't shared, but they aren't protected either: anyone using the
same browser profile can see them.

### Public API

| Risk                 | What limits it                             | What remains                                              |
| -------------------- | ------------------------------------------ | --------------------------------------------------------- |
| Too many requests    | API Gateway limits; a traffic alarm        | Limits are shared, so one visitor can block everyone else |
| Gemini quota used up | One analysis every 10 seconds, bursts of 2 | One visitor can use the whole quota                       |
| Unexpected costs     | Rate limits, alarms, budget emails         | **Nothing stops spending automatically**                  |
| Functions busy       | Low rate for the slow Analyze route        | No concurrency is reserved for any function               |
| CloudFront bypassed  | The same limits and validation apply       | The API also answers at its own `execute-api` address     |

AWS applies API Gateway throttling on a best-effort basis, so it isn't a guaranteed
limit. There is no web application firewall (AWS WAF) and no limit for each visitor.

### Other limitations

- **TLS.** CloudFront's default certificate is used, so the minimum TLS version can't
  be raised. Terraform records it as `TLSv1`.
- **Terraform state** is a file on one computer, with no shared storage or locking
  between people. It contains the alert email and resource identifiers.
- **Recovery.** Point-in-time recovery is on for the table, but deletion protection is
  off. The bucket has no versioning; its files can be rebuilt from the code.
- **Audit trail.** This project doesn't set up CloudTrail, GuardDuty or CloudFront
  access logs.
- **Dependencies.** On 24 December 2026, `npm audit` reported 37 advisories, 3 of them
  critical (`vite`, `cross-spawn`, `proxy-addr`). They haven't been fixed, and
  whether they affect the deployed app hasn't been assessed.
- **AI text** can be wrong. The checks cover its form, language and forbidden topics,
  but not its figures.

## Before production

Not implemented. Listed roughly by importance.

1. **Add sign-in**, for example with Amazon Cognito and an API Gateway JWT authorizer.
2. **Separate users' data** by taking `userId` from the verified token.
3. **Move budgets and goals** to the server, under the same access rules.
4. **Add AWS WAF** with a rate limit for each visitor, and accept API requests only
   through CloudFront.
5. **Limit AI use for each user**, and raise the Lambda concurrency quota so that
   concurrency can be reserved.
6. **Review and update dependencies**, and check them automatically.
7. **Use a custom domain** with an AWS Certificate Manager certificate and TLS 1.2 or
   later, and add a `Content-Security-Policy`.
8. **Move the Terraform state** to encrypted S3 storage with locking, and deploy from
   a pipeline with a limited role.
9. **Turn on** CloudTrail, table deletion protection and longer log retention.
10. **Prepare for personal data:** a privacy policy, deletion on request, and a check
    of the legal rules for sending financial data to Google.
