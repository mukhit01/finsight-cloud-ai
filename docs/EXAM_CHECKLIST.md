# Exam checklist

What is ready for the presentation, what still has to be confirmed, and what to do just
before it. Items under **Completed** were checked on 24 December 2026. The live site can
change, so check it again on the day.

## Completed

**Working site**

- [x] <https://d1yxxsgjxlqbt6.cloudfront.net> opens (status 200)
- [x] `GET /api/transactions` and `GET /api/summary` return data

**Demo data**

- [x] 98 transactions are stored in the live app, 16 of them in December 2026

**GitHub**

- [x] <https://github.com/mukhit01/finsight-cloud-ai> opens without signing in

**Terraform configuration**

- [x] `terraform validate` succeeds and `terraform fmt -check` finds nothing to change
- [x] The local state lists 72 resources

**AWS architecture**

- [x] [ARCHITECTURE.md](ARCHITECTURE.md) matches the Terraform files, and its diagrams
      display on GitHub

**Documentation**

- [x] Technical: [ARCHITECTURE.md](ARCHITECTURE.md),
      [TECHNICAL_DOCUMENTATION.md](TECHNICAL_DOCUMENTATION.md),
      [SECURITY.md](SECURITY.md) and [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- [x] Operations: [OPERATIONS_GUIDE.md](OPERATIONS_GUIDE.md) and
      [COST_ANALYSIS.md](COST_ANALYSIS.md) are written

**Screenshots**

- [x] Five pages of the app are in [`images/`](images)

**No secrets in the public repository**

- [x] The Gemini key, alert email and AWS account ID aren't in any tracked file or in the
      Git history
- [x] The Terraform state, saved plan, `terraform.tfvars` and `backend/.env` are ignored by
      Git and were never committed

## Needs verification

- [ ] **Gemini request succeeds.** It worked once after deployment, in Russian. On 24 December 2026, every
      live attempt failed with `ai_timeout`. Google itself answered 503
      (`service_unavailable`) to the same requests sent from a computer, so the cause is
      probably an overload at Google. Try again on other days, in English
- [ ] **CloudWatch dashboard** opens and shows data. It exists in the Terraform state, but
      wasn't opened in this check because the AWS session had expired
- [ ] Real AWS resources still match the code: `terraform plan` reports no changes
- [ ] All six alarms are in the `OK` state
- [ ] An alarm email really arrives
- [ ] The AWS account's plan and credits last beyond the exam and the grading
- [ ] Actual costs so far, in the Billing console
- [ ] The Gemini quota and billing tier, in Google AI Studio
- [ ] A native speaker has read the Kazakh text
- [ ] The operations documents are published on GitHub

## Before presentation

**A few days before**

- [ ] [Back up the Terraform state](OPERATIONS_GUIDE.md#backing-up-the-terraform-state)
      outside the project and off this computer
- [ ] Take screenshots of a finished AI analysis and of the CloudWatch dashboard, without
      the account ID
- [ ] Practise [DEMO_SCRIPT.md](DEMO_SCRIPT.md) with a timer
- [ ] Read [Security](SECURITY.md#known-limitations-and-risks) and be ready to explain the
      limitations

**On the day**

- [ ] Open the site and GitHub on the network you will present from
- [ ] In the presentation browser, remove the demo data and load it again
- [ ] Check that visitors haven't added unsuitable records
- [ ] Get a finished analysis in the backup tab and leave it open
- [ ] Sign in to AWS and open the dashboard
- [ ] Open the five tabs from [DEMO_SCRIPT.md](DEMO_SCRIPT.md#before-you-start)
- [ ] Turn off notifications, close private tabs and hide the AWS account ID
- [ ] Charge the laptop and bring the charger

**Don't do before the exam**

- Don't run `terraform apply` or `terraform destroy`.
- Don't update dependencies or change the code.
- Don't replace the Gemini key unless it has stopped working.
