# The code is bundled by "npm run build:api", which must run first.

locals {
  functions = {
    transactions = { in_vpc = true, timeout = 10, memory = 512 }
    summary      = { in_vpc = true, timeout = 10, memory = 512 }
    # Outside the VPC, because it needs the internet to reach Gemini.
    analyze = { in_vpc = false, timeout = 29, memory = 512 }
  }
}

data "archive_file" "lambda" {
  for_each = local.functions

  type             = "zip"
  source_file      = "${path.module}/../backend/dist/lambda/${each.key}/index.mjs"
  output_path      = "${path.module}/build/${each.key}.zip"
  output_file_mode = "0644"
}

resource "aws_lambda_function" "api" {
  for_each = local.functions

  function_name = "${var.project}-${each.key}"
  description   = "FinSight API: ${each.key}"
  role          = aws_iam_role.lambda[each.key].arn

  runtime          = "nodejs24.x"
  architectures    = ["arm64"]
  handler          = "index.handler"
  filename         = data.archive_file.lambda[each.key].output_path
  source_code_hash = data.archive_file.lambda[each.key].output_base64sha256

  memory_size                    = each.value.memory
  timeout                        = each.value.timeout
  reserved_concurrent_executions = var.reserved_concurrency[each.key]

  environment {
    variables = merge(
      { TABLE_NAME = aws_dynamodb_table.transactions.name },
      # Keeps the SDK on the regional DynamoDB address, which the gateway
      # endpoint serves.
      each.value.in_vpc ? { AWS_ACCOUNT_ID_ENDPOINT_MODE = "disabled" } : {},
      # The parameter's name, never the key.
      each.key == "analyze" ? {
        GEMINI_KEY_PARAMETER = var.gemini_key_parameter
        GEMINI_MODEL         = var.gemini_model
      } : {},
    )
  }

  # Logs don't use this network: the Lambda service collects what the code prints
  # and sends it to CloudWatch itself. So no CloudWatch endpoint is needed.
  dynamic "vpc_config" {
    for_each = each.value.in_vpc ? [1] : []

    content {
      subnet_ids         = [for subnet in aws_subnet.private : subnet.id]
      security_group_ids = [aws_security_group.lambda.id]
    }
  }

  # The function needs these to start, write logs and reach the table.
  depends_on = [
    aws_iam_role_policy.lambda,
    aws_cloudwatch_log_group.lambda,
    aws_vpc_endpoint.dynamodb,
    aws_vpc_security_group_egress_rule.dynamodb,
    aws_route_table_association.private,
  ]
}
