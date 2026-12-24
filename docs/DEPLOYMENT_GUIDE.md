# Deployment guide

How to deploy FinSight to your own AWS account and update it. This creates
resources that may cost money.

> [!CAUTION]
> The Terraform state isn't in this repository. If FinSight is already deployed in
> your account and you don't have its `terraform.tfstate`, don't apply. Terraform
> would try to create everything again instead of updating it.

1. [Install the tools](#1-install-the-tools)
2. [Set up the AWS CLI](#2-set-up-the-aws-cli)
3. [Get the code](#3-get-the-code)
4. [Store the Gemini API key](#4-store-the-gemini-api-key)
5. [Set the Terraform variables](#5-set-the-terraform-variables)
6. [Build the page and the functions](#6-build-the-page-and-the-functions)
7. [Deploy with Terraform](#7-deploy-with-terraform)
8. [Check the app](#8-check-the-app)
9. [Update the app](#9-update-the-app)
10. [Troubleshooting](#10-troubleshooting)

Commands that differ between systems are shown for Windows PowerShell. If PowerShell
blocks `npm`, use `npm.cmd` instead.

## 1. Install the tools

| Tool                                                                                     | Needed                                               | Used for this deployment |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------------- | ------------------------ |
| [Node.js](https://nodejs.org)                                                            | 22.12 or later in the 22 series, 24, or 26 and later | 26.15.1                  |
| [Terraform](https://developer.hashicorp.com/terraform/install)                           | 1.10 or later                                        | 1.17.3                   |
| [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) | Version 2                                            | 2.44.6                   |
| [Git](https://git-scm.com)                                                               | Any recent version                                   |                          |

You also need an AWS account that may create the resources in
[Technical documentation](TECHNICAL_DOCUMENTATION.md#terraform), and a Google account
for the Gemini key.

## 2. Set up the AWS CLI

Set the region and sign in:

```powershell
aws configure set region us-east-1
aws login
```

`aws login` opens the browser and gives temporary credentials. If you use another way
to sign in, such as IAM Identity Center, use that instead. Never put credentials in
the project's files.

Check that this is the right account:

```powershell
aws sts get-caller-identity
```

## 3. Get the code

```powershell
git clone https://github.com/slowmore/finsight-cloud-ai.git
cd finsight-cloud-ai
npm ci
```

`npm ci` installs the exact versions from `package-lock.json`.

## 4. Store the Gemini API key

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. In the AWS console, choose the region **us-east-1** and open Systems Manager >
   Parameter Store > Create parameter.
3. Fill in:

   | Field   | Value                           |
   | ------- | ------------------------------- |
   | Name    | `/finsight-demo/gemini-api-key` |
   | Tier    | Standard                        |
   | Type    | SecureString                    |
   | KMS key | `alias/aws/ssm` (default)       |
   | Value   | Your Gemini key                 |

Check it without showing the key:

```powershell
aws ssm describe-parameters --region us-east-1 --query "Parameters[].[Name,Type]" --output table
```

Don't put the key in a Terraform variable, and don't import or read the parameter with
Terraform. Either would save the key in the state file.

## 5. Set the Terraform variables

```powershell
Copy-Item terraform/terraform.tfvars.example terraform/terraform.tfvars
```

Set `alert_email` in `terraform/terraform.tfvars`. Git ignores this file. The other
variables are optional:

| Variable               | Default                         | Meaning                                 |
| ---------------------- | ------------------------------- | --------------------------------------- |
| `alert_email`          | None, required                  | Receives budget and alarm emails        |
| `region`               | `us-east-1`                     | Region for everything except CloudFront |
| `project`              | `finsight-demo`                 | Starts the name of every resource       |
| `vpc_cidr`             | `10.42.0.0/16`                  | Address range of the VPC                |
| `gemini_key_parameter` | `/finsight-demo/gemini-api-key` | Name of the SSM parameter               |
| `gemini_model`         | `gemini-helium`                 | Gemini model                            |
| `reserved_concurrency` | `-1` for each function          | Reserved concurrency; `-1` means none   |
| `api_throttling`       | `{ rate = 20, burst = 100 }`    | Limit for all routes except analysis    |
| `analyze_throttling`   | `{ rate = 0.1, burst = 2 }`     | Limit for `POST /analyze`               |
| `cors_allowed_origins` | `[]`                            | Other sites that may call the API       |
| `log_retention_days`   | `7`                             | Days to keep logs                       |
| `monthly_budget_usd`   | `5`                             | Monthly budget; it only sends emails    |

Keep `reserved_concurrency` at `-1` if the account's Lambda quota is 10, as it was for
this deployment. AWS refuses to reserve concurrency from such a small quota.

Only `us-east-1` has been tested. The code also leaves out an availability zone that
is specific to that region.

## 6. Build the page and the functions

In the project folder:

```powershell
npm run lint
npm test
npm run build
npm run build:api
```

| Command             | Result                 | Terraform uses it for      |
| ------------------- | ---------------------- | -------------------------- |
| `npm run build`     | `dist/`                | Files in the S3 bucket     |
| `npm run build:api` | `backend/dist/lambda/` | Zip files of the functions |

Both builds must be finished before planning. Terraform deploys whatever is in these
folders, even if it is out of date. For AWS, leave `VITE_DATA_SOURCE` and
`VITE_API_BASE_URL` at their defaults.

## 7. Deploy with Terraform

```powershell
cd terraform
terraform init
terraform validate
terraform plan -out finsight.tfplan
```

Read the plan. A first deployment should only add resources, and change or destroy
none. The first one added 72. Then apply exactly that plan:

```powershell
terraform apply finsight.tfplan
```

This takes several minutes, mostly for CloudFront.

**The page is published in the same step.** Terraform uploads every file in `dist/`
to the bucket (`aws_s3_object.frontend`), so no separate upload is needed.

Afterwards:

1. Open the confirmation link in the email from AWS Notifications. Alarm emails don't
   arrive without it.
2. Keep a private copy of `terraform/terraform.tfstate`. Without it, Terraform can't
   update or remove the resources. Never commit it.

## 8. Check the app

Run these in the `terraform` folder.

**The page.** Open the address this prints, then open `/budget` at the same address to
check page routing:

```powershell
terraform output -raw app_url
```

**The API.** This should print a summary:

```powershell
Invoke-RestMethod "$(terraform output -raw api_url)/summary"
```

**The bucket is private.** This should fail with 403:

```powershell
Invoke-WebRequest "https://$(terraform output -raw frontend_bucket).s3.us-east-1.amazonaws.com/index.html" -UseBasicParsing
```

**Logs from a private subnet.** After the API check, entries should appear within a
minute or so:

```powershell
aws logs tail /aws/lambda/finsight-demo-summary --since 10m --region us-east-1
```

**In the browser:**

1. Add a transaction, edit it, reload the page and delete it.
2. Switch between Russian, Kazakh and English.
3. Load the demo data from the account menu, open Analytics and run an analysis. If
   it times out, try again: Gemini's response time varies.

The demo data is visible to every visitor. It can be removed from the same menu.

## 9. Update the app

After changing the code, build again and create a new plan. In the project folder:

```powershell
npm ci
npm run lint
npm test
npm run build
npm run build:api
cd terraform
terraform plan -out finsight.tfplan
```

Read the plan, then apply it:

```powershell
terraform apply finsight.tfplan
```

- A plan that destroys or replaces the table would delete all records. Don't apply it
  without a backup.
- Replacing page files in `assets/` is normal, because their names change with their
  contents.
- The CloudFront cache doesn't need clearing.
- To change the Gemini key, edit the parameter's value in Parameter Store. The function
  uses the new key within about 10 minutes. No deployment is needed.
- To change the model, set `gemini_model` and apply. Check first that
  [Google supports it](https://ai.google.dev/gemini-api/docs/models).

[terraform/README.md](../terraform/README.md#remove-everything) explains how to remove
everything.

## 10. Troubleshooting

| Problem                                      | Likely cause                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| "Your session has expired"                   | Sign in again with `aws login`                                                                |
| "No value for required variable"             | `terraform.tfvars` is missing or has no `alert_email`                                         |
| "This is the address from the example file"  | Set your own `alert_email`                                                                    |
| "The page isn't built"                       | Run `npm run build` in the project folder                                                     |
| Terraform can't find `index.mjs`             | Run `npm run build:api` in the project folder                                                 |
| "Error acquiring the state lock"             | Another Terraform command is running in this folder                                           |
| Terraform says the saved plan is stale       | Something changed since; create and read a new plan                                           |
| "AI analysis isn't set up on the server yet" | The parameter is missing or in another region, the key is wrong, or the model name is unknown |
| Analysis times out                           | Gemini took longer than 22 seconds; try again                                                 |
| Analysis fails with 429                      | The API's rate limit or the Gemini quota was reached                                          |

Reasons for failed analyses are in the log group `/aws/lambda/finsight-demo-analyze`.
