# One role per function, each with only what that function uses.

locals {
  # What each function does with the table. See backend/src/repositories/dynamo.ts.
  table_actions = {
    transactions = ["dynamodb:Query", "dynamodb:PutItem", "dynamodb:DeleteItem"]
    summary      = ["dynamodb:Query"]
    analyze      = ["dynamodb:Query"]
  }

  gemini_key_arn = "arn:aws:ssm:${var.region}:${local.account_id}:parameter${var.gemini_key_parameter}"
}

data "aws_iam_policy_document" "assume_lambda" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["lambda.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "lambda" {
  for_each = local.functions

  name               = "${var.project}-${each.key}"
  description        = "Used by the ${each.key} function"
  assume_role_policy = data.aws_iam_policy_document.assume_lambda.json
}

data "aws_iam_policy_document" "lambda" {
  for_each = local.functions

  statement {
    sid       = "Table"
    actions   = local.table_actions[each.key]
    resources = [aws_dynamodb_table.transactions.arn]
  }

  statement {
    sid       = "Logs"
    actions   = ["logs:CreateLogStream", "logs:PutLogEvents"]
    resources = ["${aws_cloudwatch_log_group.lambda[each.key].arn}:*"]
  }

  # Exactly one parameter. It is encrypted with the AWS managed key aws/ssm,
  # which needs no separate kms:Decrypt permission.
  dynamic "statement" {
    for_each = each.key == "analyze" ? [1] : []

    content {
      sid       = "GeminiKey"
      actions   = ["ssm:GetParameter"]
      resources = [local.gemini_key_arn]
    }
  }

  # The Lambda service connects a function to its subnets with these. They don't
  # support limiting to one VPC, so AWS requires "*" here.
  dynamic "statement" {
    for_each = each.value.in_vpc ? [1] : []

    content {
      sid = "AttachToVpc"
      actions = [
        "ec2:CreateNetworkInterface",
        "ec2:DescribeNetworkInterfaces",
        "ec2:DescribeSubnets",
        "ec2:DeleteNetworkInterface",
        "ec2:AssignPrivateIpAddresses",
        "ec2:UnassignPrivateIpAddresses",
      ]
      resources = ["*"]
    }
  }

  # The service needs the permissions above, but the function's own code doesn't.
  dynamic "statement" {
    for_each = each.value.in_vpc ? [1] : []

    content {
      sid       = "KeepVpcAccessFromCode"
      effect    = "Deny"
      actions   = ["ec2:*"]
      resources = ["*"]

      condition {
        test     = "ArnEquals"
        variable = "lambda:SourceFunctionArn"
        values   = ["arn:aws:lambda:${var.region}:${local.account_id}:function:${var.project}-${each.key}"]
      }
    }
  }
}

resource "aws_iam_role_policy" "lambda" {
  for_each = local.functions

  name   = "access"
  role   = aws_iam_role.lambda[each.key].id
  policy = data.aws_iam_policy_document.lambda[each.key].json
}
