# Operations guide

How to watch FinSight, find the cause of a problem, protect the Terraform state and
remove everything after the exam.

- [Where to look](#where-to-look)
- [CloudWatch dashboard](#cloudwatch-dashboard)
- [CloudWatch logs](#cloudwatch-logs)
- [CloudWatch alarms](#cloudwatch-alarms)
- [Email notifications](#email-notifications)
- [AWS Budget](#aws-budget)
- [Monitoring Lambda and API Gateway](#monitoring-lambda-and-api-gateway)
- [Finding the cause of an error](#finding-the-cause-of-an-error)
- [Troubleshooting](#troubleshooting)
- [Backing up the Terraform state](#backing-up-the-terraform-state)
- [Removing everything after the exam](#removing-everything-after-the-exam)

Everything is in the region `us-east-1`, except CloudFront and AWS Budgets, which are
global. Names use the default project name, `finsight-demo`. Commands are for Windows
PowerShell. Sign in first with `aws login`.

## Where to look

| Resource           | Name                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Dashboard          | `finsight-demo`                                                                                                    |
| Function logs      | `/aws/lambda/finsight-demo-transactions`, `/aws/lambda/finsight-demo-summary`, `/aws/lambda/finsight-demo-analyze` |
| API access log     | `/aws/apigateway/finsight-demo`                                                                                    |
| Notification topic | `finsight-demo-alerts`                                                                                             |
| Budget             | `finsight-demo-monthly`                                                                                            |
| Table              | `finsight-demo-transactions`                                                                                       |

These are defined in [`monitoring.tf`](../terraform/monitoring.tf),
[`budget.tf`](../terraform/budget.tf) and [`dynamodb.tf`](../terraform/dynamodb.tf).

## CloudWatch dashboard

Print its address in the `terraform` folder:

```powershell
terraform output -raw dashboard_url
```

In the console, it is under CloudWatch > Dashboards > `finsight-demo`.

| Chart                                  | What to look for                                              |
| -------------------------------------- | ------------------------------------------------------------- |
| API requests                           | A sudden rise, or many refused (4xx) or failed (5xx) requests |
| API response time, ms (95% are faster) | A lasting rise; analysis is always the slowest                |
| Function calls                         | Which function is used, and how much                          |
| Function duration, ms (95% are faster) | Values close to the function's timeout                        |
| Function errors and throttles          | Anything above zero                                           |
| Table capacity used                    | Reads growing as more transactions are stored                 |

An empty chart usually means there was no traffic in the chosen period.

## CloudWatch logs

All four log groups keep entries for 7 days. Follow one as it is written:

```powershell
aws logs tail /aws/lambda/finsight-demo-analyze --since 1h --follow --region us-east-1
```

Press Ctrl+C to stop.

| Log        | Contents                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------ |
| Functions  | Start, end, duration and memory of each call; unexpected errors; the type of each failed AI call |
| API access | `time`, `requestId`, `route`, `status`, `latencyMs` and `error` for each request                 |

Transaction contents, IP addresses and the Gemini key aren't logged.

To find failed requests, open CloudWatch > Logs Insights, choose
`/aws/apigateway/finsight-demo` and run:

```
fields time, route, status, latencyMs, error
| filter status >= 400
| sort @timestamp desc
| limit 50
```

## CloudWatch alarms

| Alarm                               | Fires when                                                     | First step                                        |
| ----------------------------------- | -------------------------------------------------------------- | ------------------------------------------------- |
| `finsight-demo-transactions-errors` | The function crashes or times out at least once in 5 minutes   | Read its log                                      |
| `finsight-demo-summary-errors`      | The same, for Summary                                          | Read its log                                      |
| `finsight-demo-analyze-errors`      | The same, for Analyze                                          | Read its log                                      |
| `finsight-demo-throttles`           | Lambda refuses at least one call in 5 minutes, in any function | Check traffic and the account's concurrency quota |
| `finsight-demo-api-5xx`             | The API returns at least 5 server errors in 5 minutes          | Check whether they come from `POST /analyze`      |
| `finsight-demo-api-traffic`         | The API gets at least 5,000 requests in an hour                | Check for abuse                                   |

Missing data counts as normal, so a quiet app doesn't raise an alarm. Alarms send an
email when they fire, but not when they return to `OK`.

A Gemini timeout is handled by the code. It counts towards `finsight-demo-api-5xx` and
not towards `finsight-demo-analyze-errors`.

List the current states:

```powershell
aws cloudwatch describe-alarms --alarm-name-prefix finsight-demo --query "MetricAlarms[].[AlarmName,StateValue]" --output table --region us-east-1
```

## Email notifications

```mermaid
flowchart LR
  lambda[Lambda metrics] --> alarms[6 CloudWatch alarms]
  api[API Gateway metrics] --> alarms
  alarms --> sns[SNS topic finsight-demo-alerts]
  sns --> email([Alert email])
  cost[Account cost data] --> budget[Budget finsight-demo-monthly]
  budget --> email
```

SNS sends alarm emails only after the address is confirmed through the link in the
first email from AWS. Check it:

```powershell
aws sns list-subscriptions-by-topic --topic-arn (aws sns list-topics --query "Topics[?ends_with(TopicArn, ':finsight-demo-alerts')].TopicArn" --output text --region us-east-1) --query "Subscriptions[].SubscriptionArn" --output text --region us-east-1
```

`PendingConfirmation` means the link hasn't been opened. The subscription was confirmed
after the first deployment. Delivery of a real alarm or budget email hasn't been tested.

Every alarm email also contains an unsubscribe link. If it is opened by mistake, alarms
stop arriving.

## AWS Budget

> [!IMPORTANT]
> AWS Budgets only sends notifications. It is **not a spending limit**: when the budget
> is exceeded, nothing is stopped and charges continue.

`finsight-demo-monthly` is a monthly budget of $5. It covers the whole AWS account, not
only FinSight. It sends an email when:

- actual costs pass 50% ($2.50);
- actual costs pass 100% ($5);
- the forecast for the month passes 100%.

Budget emails go directly to the address, without SNS. AWS updates cost data only a few
times a day, so an email can arrive hours after the money was spent. The
`finsight-demo-api-traffic` alarm reacts sooner.

The budget doesn't include Google's charges for Gemini.

## Monitoring Lambda and API Gateway

| What                  | Where                                | Normal                                              |
| --------------------- | ------------------------------------ | --------------------------------------------------- |
| Crashes               | Lambda metric `Errors`               | 0                                                   |
| Refused calls         | Lambda metric `Throttles`            | 0                                                   |
| Speed                 | Lambda metric `Duration`             | Well below 10 s; below 29 s for Analyze             |
| Calls running at once | Lambda metric `ConcurrentExecutions` | Below the account quota, which was 10 at deployment |
| Requests              | API Gateway metric `Count`           | Matches real use                                    |
| Refused requests      | API Gateway metric `4xx`             | Low; includes 429 from rate limits                  |
| Server errors         | API Gateway metric `5xx`             | 0, apart from Gemini failures                       |

`ConcurrentExecutions` isn't on the dashboard. Find it under CloudWatch > Metrics >
Lambda.

After any change, do a quick check in the `terraform` folder:

```powershell
Invoke-RestMethod "$(terraform output -raw api_url)/summary"
```

## Finding the cause of an error

```mermaid
flowchart TB
  start([Something is wrong]) --> page{Does the page open?}
  page -->|No| cf[Check CloudFront and the bucket]
  page -->|Yes| data{Do transactions load?}
  data -->|No| status{Which status in the access log?}
  status -->|429| rate[Rate limit reached: wait and check traffic]
  status -->|5xx| fnlog[Read the Transactions log]
  status -->|No entry| net[Check the browser's network tab and CloudFront]
  data -->|Yes| ai{Does the AI analysis work?}
  ai -->|No| ailog[Read the Analyze log]
  ai -->|Yes| other[Check the single failing action]
```

1. In the browser, press F12, open Network and find the failed `/api/` request. Its
   reply has an `error.code`, listed in
   [Technical documentation](TECHNICAL_DOCUMENTATION.md#error-handling).
2. Find the request in the access log by time and route.
3. Read the log of that function for the same time.
4. If nothing was changed in the code, check the
   [AWS Health Dashboard](https://health.aws.amazon.com/health/status).

## Troubleshooting

| Sign                                   | Likely cause                                                     | What to do                                                                                                             |
| -------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Analysis fails with `ai_timeout` (504) | Gemini took longer than 22 seconds                               | Try again later. On 24 December 2026 this happened on every attempt, while Google was answering 503 to direct requests |
| `ai_quota` (429)                       | The Gemini quota is used up                                      | Check it in Google AI Studio                                                                                           |
| `ai_not_configured` (503)              | The SSM parameter is missing, or Google rejects the key or model | Check the parameter's name and region, then the key                                                                    |
| `ai_unavailable` (502)                 | Google returned an error or couldn't be reached                  | Try again later                                                                                                        |
| `ai_invalid` (502)                     | Gemini's reply failed the checks                                 | Try again                                                                                                              |
| `nothing_to_analyze` (422)             | The chosen month has no transactions                             | Choose another month or load demo data                                                                                 |
| 429 on other actions                   | More than 20 requests a second                                   | Wait; check the traffic if it repeats                                                                                  |
| 500 `internal`                         | An unexpected error                                              | Read the function's log                                                                                                |
| Page opens, but an old version shows   | The browser kept old files                                       | Reload with Ctrl+F5                                                                                                    |
| Records changed or disappeared         | Another visitor changed them; the data is shared                 | Remove and load the demo data again                                                                                    |
| Budgets or goals are missing           | They are stored in one browser                                   | Use the same browser, or load demo data there                                                                          |
| No alarm emails                        | The subscription isn't confirmed, or the email is in spam        | See [Email notifications](#email-notifications)                                                                        |
| Whole site unavailable                 | The AWS account was closed or suspended                          | Check the plan in the Billing console                                                                                  |

Deployment problems are covered in the
[Deployment guide](DEPLOYMENT_GUIDE.md#10-troubleshooting).

**Restoring transactions.** Point-in-time recovery can restore the table to any second of
the last 35 days, but not to before the table was created. A restore creates a new
table; it doesn't repair the existing one. This hasn't been tested. For demo data, it is
easier to load it again.

## Backing up the Terraform state

`terraform/terraform.tfstate` is the only record that connects the code to the deployed
resources. Without it, Terraform can neither update nor remove them. Git ignores the
file, so GitHub has no copy.

> [!CAUTION]
> Never commit, publish or send the state to anyone. It contains the alert email, the
> AWS account ID and all resource identifiers. It doesn't contain the Gemini key.

Make sure no Terraform command is running. In the project folder, copy the state and the
variables to a private folder outside the project:

```powershell
$backup = "$HOME\finsight-backup-$(Get-Date -Format yyyy-MM-dd-HHmm)"
```

```powershell
New-Item -ItemType Directory $backup
```

```powershell
Copy-Item terraform\terraform.tfstate, terraform\terraform.tfvars $backup
```

Check that the copy is identical. Both hashes should match:

```powershell
Get-FileHash terraform\terraform.tfstate, "$backup\terraform.tfstate" | Format-Table Hash, Path
```

Then put a second copy somewhere off this computer, such as an encrypted USB drive.
Repeat this after every `terraform apply`.

**To restore,** copy the newest file back to `terraform/terraform.tfstate`, then run
`terraform plan`. It should report no changes. If it wants to create everything, stop:
the state is wrong.

## Removing everything after the exam

> [!CAUTION]
> This permanently deletes the site and its records. Do it only after the grade is
> final.

**1. Prepare**

- Save any screenshots you still need.
- [Back up the state](#backing-up-the-terraform-state).
- Check that you are signed in to the right account:

```powershell
aws sts get-caller-identity
```

**2. Review what will be deleted**

In the `terraform` folder:

```powershell
terraform plan -destroy -out destroy.tfplan
```

The plan should only destroy resources, and all of them should belong to
`finsight-demo`. The first deployment had 72. Stop if you see anything else.

**3. Delete**

```powershell
terraform apply destroy.tfplan
```

CloudFront takes several minutes. The network interfaces of the private functions can
take up to 45 minutes to disappear. If the command fails partway, make a new destroy plan
and continue; don't delete the state.

If it reports that the bucket isn't empty, files were added outside Terraform. Look at
them first, then follow [terraform/README.md](../terraform/README.md#remove-everything).

**4. Delete what Terraform doesn't manage**

```powershell
aws ssm delete-parameter --name /finsight-demo/gemini-api-key --region us-east-1
```

Then delete the Gemini key in [Google AI Studio](https://aistudio.google.com/apikey).

**5. Check**

This should print nothing in the `terraform` folder:

```powershell
terraform state list
```

- Look in the console for anything named `finsight-demo`: CloudFront, S3, Lambda, API
  Gateway, DynamoDB, VPC, CloudWatch, SNS and Budgets.
- Because point-in-time recovery was on, DynamoDB keeps a final backup of the deleted
  table for 35 days
  [at no additional cost](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/PointInTimeRecovery_Howitworks.html).
- The budget is deleted as well, so check the Billing console yourself over the next few
  days.
- Keep the state backup until the bill shows no new charges.

Removal hasn't been tested on this deployment.
