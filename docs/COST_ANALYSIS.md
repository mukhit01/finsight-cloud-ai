# Cost analysis

What FinSight can cost to run in `us-east-1`. Prices were read on 24 December 2026.
Taxes aren't included.

> [!NOTE]
> The amounts here are **calculated estimates, not actual charges**. The account's bill
> wasn't available when this was written. Check real costs in AWS Billing and Cost
> Management, and in Google AI Studio.

- [Summary](#summary)
- [1. Free limits](#1-free-limits)
- [2. Paid operations](#2-paid-operations)
- [3. Estimate for a small demo](#3-estimate-for-a-small-demo)
- [4. Sources of unexpected costs](#4-sources-of-unexpected-costs)
- [5. Ways to reduce costs](#5-ways-to-reduce-costs)
- [Sources](#sources)

## Summary

- There are no servers or NAT gateway, so almost nothing is charged while the app is idle.
- A small demo should cost close to $0 a month on AWS within the free limits.
- Without any free limits, the same use would cost about $0.82 a month on AWS, not
  counting the dashboard. Nearly all of it is for alarms.
- The app is public and nothing stops spending automatically. Abuse is the main risk.
- The largest possible cost is Gemini, if its project uses paid billing.

## 1. Free limits

| Service                               | Free each month                                                      | Conditions                                                                          |
| ------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Lambda                                | 1 million requests and 400,000 GB-seconds                            | Shared by all functions in the account                                              |
| API Gateway                           | 1 million HTTP API calls                                             | Only for new AWS customers, for up to 12 months                                     |
| DynamoDB                              | 25 GB of storage                                                     | On-demand reads and writes aren't free; the free capacity is for provisioned tables |
| S3                                    | Not confirmed                                                        | The page mentions credits for new customers; check the console                      |
| CloudFront                            | 1 TB of data transfer, 10 million requests, 2 million function calls | Pay-as-you-go pricing. Transfer from S3 and other AWS origins to CloudFront is free |
| CloudWatch                            | 5 GB of logs, 10 alarm metrics, 3 dashboards of up to 50 metrics     | Shared by the whole account                                                         |
| SNS                                   | 1,000 emails                                                         |                                                                                     |
| Parameter Store                       | Standard parameters and standard throughput                          | No additional charge                                                                |
| AWS KMS, which decrypts the parameter | 20,000 requests                                                      | AWS managed keys have no storage charge                                             |
| AWS Budgets                           | Budgets that only send notifications                                 | No charge                                                                           |
| VPC                                   | Subnets, route tables, internet gateway, DynamoDB gateway endpoint   | No hourly charge                                                                    |
| Gemini API                            | `gemini-helium` input and output on the free tier                    | Quota-limited, and content may be used to improve Google's products                 |

FinSight has 8 alarm metrics (the throttling alarm counts three) and one dashboard with
18 metrics. Both fit within the free limits if nothing else in the account uses them.

**Free plan and credits.** New AWS accounts get up to $200 in credits. On the free plan,
AWS doesn't charge, but the account closes after 6 months or when the credits run out,
whichever comes first. The site would then stop working. Check the plan and its end date
in the Billing console before the exam.

## 2. Paid operations

Prices after the free limits:

| Service           | Charged for                             | Price                       |
| ----------------- | --------------------------------------- | --------------------------- |
| Lambda (Arm)      | Requests                                | $0.20 per million           |
|                   | Compute time                            | $0.0000133334 per GB-second |
| API Gateway       | HTTP API requests                       | $1.00 per million           |
| DynamoDB          | Write request units                     | $0.625 per million          |
|                   | Read request units                      | $0.125 per million          |
|                   | Storage above 25 GB                     | $0.25 per GB-month          |
|                   | Point-in-time recovery                  | $0.20 per GB-month          |
| S3 Standard       | Storage                                 | $0.023 per GB-month         |
|                   | `PUT` and `LIST` requests               | $0.005 per 1,000            |
|                   | `GET` requests                          | $0.004 per 10,000           |
| CloudFront        | Data transfer, Europe and North America | $0.085 per GB               |
|                   | HTTPS requests, Europe                  | $0.0120 per 10,000          |
|                   | CloudFront Functions                    | $0.10 per million           |
| CloudWatch        | Log ingestion                           | $0.50 per GB                |
|                   | Log storage                             | $0.03 per GB-month          |
|                   | Alarm metrics                           | $0.10 each per month        |
|                   | Extra dashboards                        | Not confirmed               |
| SNS               | Emails                                  | $2.00 per 100,000           |
| KMS               | Decrypt requests                        | $0.03 per 10,000            |
| Gemini, paid tier | Input                                   | $1.50 per million tokens    |
|                   | Output, including thinking              | $7.50 per million tokens    |

CloudFront's data transfer price depends on the visitor's location. The page groups
countries by region, and the group for Kazakhstan wasn't confirmed.

## 3. Estimate for a small demo

Assumptions for one month:

- 30 visits, each loading the page without a cache (1.1 MB, 9 requests);
- 1,000 API requests: 800 lists, 150 changes and 50 analyses;
- about 100 stored transactions, so a list is about 23 KB and uses at most 10 read units;
- 0.2 seconds for a normal call and 10 seconds for an analysis, with 512 MB of memory;
- 2 KB of logs for each API request.

These are assumptions, not measurements. The last column ignores every free limit.

| Service                 | Use                               | Without free limits                       |
| ----------------------- | --------------------------------- | ----------------------------------------- |
| Lambda                  | 1,000 requests, 345 GB-seconds    | $0.005                                    |
| API Gateway             | 1,000 requests                    | $0.001                                    |
| DynamoDB                | 8,500 read units, 150 write units | $0.001                                    |
| S3                      | 1.1 MB, up to 270 `GET` requests  | Less than $0.001                          |
| CloudFront              | 0.06 GB, 1,270 requests           | $0.007                                    |
| CloudWatch logs         | 2 MB                              | $0.001                                    |
| CloudWatch alarms       | 8 metrics                         | $0.80                                     |
| CloudWatch dashboard    | 1 dashboard                       | Not confirmed; free as one of the first 3 |
| SNS                     | A few emails                      | Less than $0.001                          |
| Parameter Store and KMS | Up to 50 reads                    | Less than $0.001                          |
| **AWS total**           |                                   | **About $0.82, plus the dashboard**       |

With the free limits, only DynamoDB and S3 requests remain, plus API Gateway if its free
offer doesn't apply. Together that is **less than $0.01 a month**.

**Gemini** is billed by Google:

| Tier | 50 analyses                                                    |
| ---- | -------------------------------------------------------------- |
| Free | $0, within the quota                                           |
| Paid | About $0.90, assuming 2,000 input and 2,000 output tokens each |

Real token counts weren't measured. The code limits output to 8,192 tokens, so one
analysis can't use more than about $0.06 of output on the paid tier.

## 4. Sources of unexpected costs

The API has no sign-in, so anyone can send requests. This table shows a deliberately bad
case: the rate limits used fully, day and night, for 30 days. It ignores free limits.

| Source                                                     | Use in 30 days                                | Cost             |
| ---------------------------------------------------------- | --------------------------------------------- | ---------------- |
| API Gateway, 20 requests a second                          | 51.8 million requests                         | $52              |
| Lambda, 0.1 seconds each                                   | 51.8 million requests, 2.6 million GB-seconds | $45              |
| DynamoDB, 10 read units each                               | 518 million read units                        | $65              |
| **Subtotal**                                               |                                               | **About $162**   |
| Analyze Lambda, one call every 10 seconds, 10 seconds each | 259,200 calls, 1.3 million GB-seconds         | $17              |
| Gemini on the paid tier, at $0.018 each                    | 259,200 analyses                              | **About $4,700** |

Data transfer, CloudFront requests and logs would be added to this. Google's own quotas
and spending limits would probably stop the Gemini requests much earlier, but this
project doesn't set them.

Other causes:

- **The budget isn't a limit.** `finsight-demo-monthly` sends emails about AWS costs and
  stops nothing. It doesn't see Google's charges.
- **Rate limits aren't guaranteed.** AWS applies API Gateway throttling on a best-effort
  basis.
- **Page downloads** through CloudFront have no rate limit.
- **More records cost more.** Every list, summary and analysis reads all transactions.
- **The free plan or credits end,** or the account moves to the paid plan.
- **Other projects** in the same account use up the shared free limits.
- **Forgotten resources** keep running after the exam.

## 5. Ways to reduce costs

Already in place:

- No NAT gateway: Analyze runs outside the VPC, and DynamoDB uses a gateway endpoint.
- Lambda on Arm, and DynamoDB billed per request.
- Logs kept for 7 days.
- Page files cached for a year, and CloudFront limited to price class 200.
- Low rate limits, especially for analysis.
- No automatic retries of Gemini requests.

Possible, but not implemented:

| Change                                                                                     | Effect                                                        |
| ------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| Keep the Gemini project on the free tier, or set a spending limit in Google AI Studio      | Removes the largest risk                                      |
| [Remove everything](OPERATIONS_GUIDE.md#removing-everything-after-the-exam) after the exam | Ends all AWS charges                                          |
| Add sign-in                                                                                | Stops anonymous use                                           |
| Lower `api_throttling`                                                                     | Reduces the worst case, but may slow the loading of demo data |
| Store finished analyses                                                                    | Avoids paying twice for the same month                        |
| Load transactions by month                                                                 | Fewer read units as the data grows                            |
| Turn off point-in-time recovery                                                            | Saves almost nothing at this size                             |

For urgent cases, setting the API stage's throttling to zero in the API Gateway console
should stop the API at once. This hasn't been tested, and the next `terraform apply`
would reverse it.

## Sources

AWS prices for Lambda, API Gateway, DynamoDB, S3, CloudWatch logs and alarms, and SNS come
from the public
[AWS Price List](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/price-changes.html)
for `us-east-1`, published in December 2026. Other prices and the free limits come from
these pages:

- [Lambda](https://aws.amazon.com/lambda/pricing/)
- [API Gateway](https://aws.amazon.com/api-gateway/pricing/)
- [DynamoDB on-demand](https://aws.amazon.com/dynamodb/pricing/on-demand/)
- [S3](https://aws.amazon.com/s3/pricing/)
- [CloudFront pay-as-you-go](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)
- [CloudWatch](https://aws.amazon.com/cloudwatch/pricing/)
- [Systems Manager](https://aws.amazon.com/systems-manager/pricing/)
- [KMS](https://aws.amazon.com/kms/pricing/)
- [AWS Budgets](https://aws.amazon.com/aws-cost-management/aws-budgets/pricing/)
- [AWS Free Tier](https://aws.amazon.com/free/)
- [Gemini API](https://ai.google.dev/gemini-api/docs/pricing)

Prices change. Check these pages again before relying on the figures.
