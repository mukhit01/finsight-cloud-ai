# Deploying FinSight to AWS

```
Browser ── HTTPS ── CloudFront ─┬─ /*      private S3 bucket (page files)
                                └─ /api/*  API Gateway (HTTP API)
                                            ├─ Transactions ─┐ private subnets
                                            ├─ Summary ──────┤ gateway endpoint
                                            │                └─ DynamoDB
                                            └─ Analyze: outside the VPC
                                                ├─ DynamoDB
                                                ├─ SSM (Gemini key)
                                                └─ Gemini
```

There is no NAT gateway. The app has no sign-in, so anyone with the address can
read, change and delete its records. **Use made-up data only.**

## Before the first deployment

You need Terraform 1.10 or later, Node.js, and the AWS CLI signed in to the
right account. Check the account:

```powershell
aws sts get-caller-identity
```

### 1. Store the Gemini key

In the AWS console, in **us-east-1**, open Systems Manager > Parameter Store >
Create parameter:

- Name: `/finsight-demo/gemini-api-key`
- Tier: Standard
- Type: **SecureString**, with the default key `alias/aws/ssm`
- Value: the Gemini key

The console keeps the key out of your command history. Terraform knows only the
parameter's name. Don't import the parameter or read it with a `data` block:
either would write the key to the state file.

### 2. Set your email

```powershell
Copy-Item terraform.tfvars.example terraform.tfvars
```

Then put your address in `terraform.tfvars`, which Git ignores.

## Deploy

Build in the project folder. Terraform uploads what these commands produce:

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run build:api
```

Then, in this folder:

```powershell
terraform init
terraform plan -out=finsight.tfplan
terraform apply finsight.tfplan
```

Read the plan before applying it. The first deployment takes several minutes,
mostly for CloudFront. Afterwards:

1. Open the link in the email from AWS Notifications, or alarms won't arrive.
2. Open the address from `terraform output app_url`.
3. Check the API through CloudFront. This should print a summary, not a web page:

   ```powershell
   Invoke-RestMethod "$(terraform output -raw api_url)/summary"
   ```

4. Check that a function in the private subnets can log. After step 3, this should
   print lines starting with START and END within a minute:

   ```powershell
   aws logs tail /aws/lambda/finsight-demo-summary --since 10m --region us-east-1
   ```

## Update

Build again, then plan and apply. A changed page shows on the next visit, with no
need to clear the CloudFront cache.

After replacing the Gemini key in Parameter Store, wait up to ten minutes for the
function to pick it up.

## Things to know

- **State.** `terraform.tfstate` is the only record of what was created. It stays
  on this computer and out of Git. Keep a copy: without it, Terraform can't
  update or remove anything.
- **CORS.** The page and the API share one address, so browsers don't need CORS,
  and no other site may read the API. To allow one, set `cors_allowed_origins`.
- **Concurrency.** A new AWS account may run only 10 functions at once, and AWS
  refuses to reserve any of them. `reserved_concurrency` is therefore off.
  Throttling in API Gateway still limits traffic.
- **Shared use.** There is no sign-in, so all visitors see and edit the same
  records, and share the limits below. One busy visitor can make requests fail for
  everyone else, with status 429 (or 503 if 10 functions are already running).
  - All routes except analysis: 20 requests a second, in bursts of up to 100.
  - `POST /analyze`: one request every ten seconds, in bursts of up to 2. It also
    uses the project's one Gemini quota.
  - AWS applies throttling on a best-effort basis, so it is not a spending limit.
- **Logs** of the two functions in private subnets reach CloudWatch without an
  endpoint or a NAT gateway, because the Lambda service delivers them. Code that
  called the CloudWatch API itself would need an endpoint.
- **Budget.** It sends emails and stops nothing. It covers the whole account.

## Remove everything

This deletes all records for good:

```powershell
aws s3 rm "s3://$(terraform output -raw frontend_bucket)" --recursive
terraform destroy
```

The functions' network interfaces can take up to 45 minutes to disappear. Delete
the Gemini parameter by hand, because Terraform doesn't manage it.
