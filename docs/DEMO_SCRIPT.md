# Demo script

A 10-minute presentation of FinSight. It uses only the app and infrastructure that are
already deployed. Nothing is built, applied or changed in AWS.

| Time                                                             | Part                                     | Length |
| ---------------------------------------------------------------- | ---------------------------------------- | ------ |
| [00:00–01:00](#00000100-introduction-and-project-overview)       | Introduction and Project Overview        | 1 min  |
| [01:00–03:00](#01000300-frontend-demonstration)                  | Frontend Demonstration                   | 2 min  |
| [03:00–05:00](#03000500-gemini-ai-integration)                   | Gemini AI Integration                    | 2 min  |
| [05:00–07:00](#05000700-aws-architecture)                        | AWS Architecture                         | 2 min  |
| [07:00–08:00](#07000800-terraform-and-infrastructure-as-code)    | Terraform and Infrastructure as Code     | 1 min  |
| [08:00–09:00](#08000900-security-monitoring-and-cost-management) | Security, Monitoring and Cost Management | 1 min  |
| [09:00–10:00](#09001000-conclusion)                              | Conclusion                               | 1 min  |

The speech is about 1,000 words, which leaves time for clicking. Practise with a timer.
Questions are for after the talk, or for whenever the teacher asks them.

## Before you start

Finish the [exam checklist](EXAM_CHECKLIST.md) first. Then, in the browser you will
present from:

1. Open <https://d1yxxsgjxlqbt6.cloudfront.net> and choose **English**.
2. In the account menu (**Demo user**), choose **Remove demo data** if it is shown, then
   **Load demo data**. This matters because budgets and goals are stored in each browser,
   and because demo records end on the day they are loaded.
3. Open these tabs in order:

   | Tab | Page                                                                                                                               |
   | --- | ---------------------------------------------------------------------------------------------------------------------------------- |
   | 1   | The app, on **Dashboard**                                                                                                          |
   | 2   | The app, on **Analytics**, with a **finished** AI analysis. Don't reload it                                                        |
   | 3   | [ARCHITECTURE.md](https://github.com/mukhit01/finsight-cloud-ai/blob/main/docs/ARCHITECTURE.md) on GitHub, at the overview diagram |
   | 4   | The [`terraform`](https://github.com/mukhit01/finsight-cloud-ai/tree/main/terraform) folder on GitHub                              |
   | 5   | The CloudWatch dashboard `finsight-demo`, signed in                                                                                |

4. Hide the AWS account number, for example by zooming in on the charts. Close email and
   other private tabs.

> [!WARNING]
> Gemini doesn't always answer within the 22-second limit. Tab 2 is the backup, so get a
> finished analysis there before the talk. Save a screenshot of it too.

If early in the month there are few records, choose the previous month in Analytics, in
both tabs.

## 00:00–01:00: Introduction and Project Overview

**Open:** tab 1, Dashboard.

**Show:** the whole page, without clicking.

**Say:**

> Good morning. My project is FinSight, a cloud-based AI personal finance assistant.
>
> Many people record their spending but don't see what the numbers mean. FinSight collects
> income, expenses, budgets and savings goals in one place. Then it uses artificial
> intelligence to explain them in plain language.
>
> The application runs on AWS and is fully serverless. The frontend is written in React,
> the backend is three Lambda functions, and the infrastructure is described in Terraform.
>
> The interface started from an open-source project under the MIT license, which I credit
> in the repository. The cloud backend, the AI integration and the infrastructure were
> added in this project.
>
> All the data you will see is made up.

**Possible questions**

- _Why serverless?_ There are no servers to manage, and an idle app costs almost nothing.
- _What did you add to the original project?_ The AWS backend, the Gemini analysis, the
  Terraform infrastructure, three languages, a redesigned interface, and tests.

## 01:00–03:00: Frontend Demonstration

**Open:** tab 1.

**Show:**

1. **Dashboard:** the balance and the income and expenses chart.
2. **Transactions:** press **Add transaction**. Enter type Expense, amount `5000`,
   category Food and description `Exam demo`. Save it, then reload the page.
3. Delete the same transaction.
4. **Budget** and **Goals:** a few seconds each.
5. Switch the language to Kazakh, then back to English.

**Say:**

> This is the dashboard. It shows the total balance, this month's income and expenses, and
> how they change over time.
>
> Let me add a transaction. I choose an expense, enter five thousand tenge, select Food and
> save it.
>
> The browser sent this record through CloudFront and API Gateway to a Lambda function.
> The function checked every field and saved it in DynamoDB. If I reload the page, the
> record is still here, because it is stored in the cloud and not in my browser.
>
> Now I delete it, and it is removed from the database.
>
> On the Budget page I set a monthly limit for each category and see how much is left. On
> the Goals page I follow my savings. In this version, budgets and goals are stored in the
> browser.
>
> The interface works in Russian, Kazakh and English. Dates and amounts follow the selected
> language.

**Possible questions**

- _Why are budgets and goals kept in the browser?_ To keep the project small. Transactions
  show the full cloud path. Moving the rest would use the same pattern.
- _What if someone sends wrong data directly to the API?_ The server checks everything
  again and answers with 400 and a list of the wrong fields.
- _Can two people see each other's transactions?_ Yes. It is a shared demo without sign-in.

## 03:00–05:00: Gemini AI Integration

**Open:** tab 1, **Analytics**.

**Show:**

1. Press **Analyze finances** straight away, then talk while it works.
2. If it finishes, show the summary, the observations and the three recommendations.
3. If it fails, or isn't ready after about 25 seconds, go to tab 2 and show the finished
   analysis.
4. Compare one figure in the text with the chart above it.

**Say while waiting:**

> I'm starting an analysis now. It can take up to half a minute, so let me explain what is
> happening.
>
> The Analyze function reads the transactions from DynamoDB and calculates all the totals
> itself. This is an important decision. Language models can make mistakes in arithmetic,
> so Gemini never does the calculations. It receives finished figures and explains them.
>
> Gemini also never receives transaction titles, notes, goal names or IDs. It sees only
> totals, category names and budget limits.
>
> The API key is encrypted in AWS Parameter Store. Only this function can read it, and it
> never reaches the browser.

**Say with the result:**

> Here is the result: a short summary, observations about the main expenses, changes,
> savings and budgets, and exactly three recommendations.
>
> Before showing this, the function checks that the answer is complete, is in the right
> language and doesn't recommend financial products.
>
> This figure matches the chart above. The page also reminds users that AI can make
> mistakes.

**Say if it fails:**

> Gemini didn't answer in time, so the application shows a clear message and lets me try
> again. The rest of the application keeps working. This is an analysis I prepared
> earlier.

**Possible questions**

- _Why does it sometimes time out?_ Gemini's response time varies. The function stops
  waiting after 22 seconds, so it can return a clear error before Lambda and API Gateway
  reach their own limits.
- _How would you fix that?_ Run the analysis in the background: accept the request, save
  the result and let the page ask for it.
- _Is the text checked for wrong figures?_ Not automatically. The model is told to copy
  figures exactly, and users can compare them with the charts.
- _Why Gemini and not Amazon Bedrock?_ Gemini has a free tier. The model is behind a small
  interface, so it can be replaced.

## 05:00–07:00: AWS Architecture

**Open:** tab 3.

**Show:** the [overview diagram](ARCHITECTURE.md#overview) for the first minute, then the
[network diagram](ARCHITECTURE.md#network).

**Say with the overview diagram:**

> This is the architecture. The user opens one CloudFront address. CloudFront takes the page
> from a private S3 bucket and sends API requests to API Gateway.
>
> API Gateway has five routes and three Lambda functions behind them. Transactions reads and
> writes records. Summary calculates monthly figures. Analyze works with Gemini.
>
> Records are stored in a DynamoDB table that is billed per request.

**Say with the network diagram:**

> The network has one VPC with two public and two private subnets in two availability
> zones.
>
> The Transactions and Summary functions run in the private subnets. They have no route to
> the internet. They reach DynamoDB through a gateway endpoint, so this traffic stays
> inside the AWS network and the endpoint has no hourly charge.
>
> The Analyze function is outside the VPC, because it must reach Google. Inside a private
> subnet it would need a NAT gateway, which is charged for every hour, even without any
> traffic. For a small project, this is a better balance.
>
> The public subnets are empty. They show the standard layout and could hold a NAT gateway
> or a load balancer later.

**Possible questions**

- _Isn't a function outside the VPC less secure?_ It isn't isolated by the network, but
  nobody can connect to it directly. Its IAM role allows only reading the table and one
  parameter, and writing its log.
- _Why two availability zones?_ If one zone fails, the functions can run in the other.
- _Why DynamoDB and not RDS?_ The access is simple, by user and by record. DynamoDB has no
  server to pay for while the app is idle.
- _What is Origin Access Control?_ CloudFront signs its requests to S3, and the bucket
  accepts only requests from this distribution.

## 07:00–08:00: Terraform and Infrastructure as Code

**Open:** tab 4.

**Show:** the list of files, then [`network.tf`](../terraform/network.tf) for a few seconds.
Don't open the state file or run any command.

**Say:**

> All of this infrastructure is described in Terraform. The first deployment created
> seventy-two resources.
>
> The code is divided by topic: network, database, functions, permissions, API, frontend,
> monitoring and budget.
>
> The process has three steps. Terraform validate checks the code. Terraform plan shows
> exactly what will change. Terraform apply makes those changes. I saved the plan, reviewed
> it, and applied exactly that plan.
>
> The advantage is that the infrastructure can be reviewed in Git like any other code, and
> created again in another account.
>
> The Gemini key isn't in the code or in the Terraform state. I created that parameter by
> hand, and Terraform knows only its name.

**Possible questions**

- _What is the state file?_ It connects the code to the real resources. It is private and
  isn't in Git.
- _What would a team need?_ Shared state in encrypted S3 storage with locking, and
  deployment from a pipeline.
- _What happens if someone changes a resource by hand?_ The next plan shows the difference.

## 08:00–09:00: Security, Monitoring and Cost Management

**Open:** tab 5.

**Show:** the six charts, especially the API requests from this talk. New data can take a
few minutes to appear.

**Say:**

> For security, each function has its own IAM role with only the permissions it needs. The
> S3 bucket is private, and the API key is encrypted.
>
> For monitoring, this CloudWatch dashboard shows requests, response times, errors and
> database use. Six alarms send an email if a function crashes, the API returns errors, or
> there is unusual traffic.
>
> For costs, there is a five-dollar monthly budget. It is important to say that a budget
> only sends notifications. It doesn't stop spending. That is why the API also has rate
> limits, especially for the AI analysis.
>
> There is one clear limitation. This demo has no sign-in, so everyone shares the same
> data. It must not be used for real financial records.

**Possible questions**

- _How much does it cost?_ My estimate for a small demo is less than one cent a month
  within the free limits, and about 82 cents without them, plus the dashboard. These are
  calculations and not a bill.
- _What is the biggest risk?_ Abuse of the public API. Sign-in and a web application
  firewall would be the first improvements.
- _Did you test the alarms?_ The email subscription is confirmed, but a real alarm email
  hasn't been tested.

If the last answer is no longer true on the day, change it.

## 09:00–10:00: Conclusion

**Open:** tab 1, Dashboard.

**Show:** the app. Leave it on the screen for questions.

**Say:**

> To conclude, FinSight is a complete cloud application: a frontend in three languages, a
> serverless backend, an AI integration, and infrastructure as code.
>
> I would like to highlight three decisions. The code does the calculations, and the AI
> only explains them. The network gives private access to the database without a costly NAT
> gateway. And every function has only the permissions it needs.
>
> For production, I would first add user sign-in with Amazon Cognito and separate each
> user's data. Then I would add a web application firewall and run the AI analysis in the
> background.
>
> The code and documentation are public on GitHub. Thank you for your attention. I'm ready
> for your questions.

**Possible questions**

- _What was the hardest part?_ Give your own answer. One example is giving private
  functions access to DynamoDB while Analyze still reaches Google.
- _How was it tested?_ With automated tests that use an emulated database and simulated
  Gemini replies, and with manual checks of the live site.
- _Did you use AI tools to build it?_ Answer honestly and follow your course's rules.

## If something goes wrong

| Problem                          | What to do                                                                                                  |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| No internet                      | Use the screenshots in [`images/`](images) and the [local version](../README.md#run-locally) if it is ready |
| Site doesn't open                | Show the screenshots and continue with the architecture                                                     |
| Demo data was changed by someone | Use what is there; the talk doesn't depend on exact figures                                                 |
| Analysis fails twice             | Use tab 2 or the saved screenshot                                                                           |
| AWS session expired              | Skip tab 5 and show a saved screenshot of the dashboard                                                     |
| Running late                     | Skip Goals, the language switch and the public subnets                                                      |
