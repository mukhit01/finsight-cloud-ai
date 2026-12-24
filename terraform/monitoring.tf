resource "aws_cloudwatch_log_group" "lambda" {
  for_each = local.functions

  name              = "/aws/lambda/${var.project}-${each.key}"
  retention_in_days = var.log_retention_days
}

resource "aws_cloudwatch_log_group" "api" {
  name              = "/aws/apigateway/${var.project}"
  retention_in_days = var.log_retention_days
}

resource "aws_sns_topic" "alerts" {
  name = "${var.project}-alerts"
}

# AWS emails this address a link that must be opened before alarms arrive.
resource "aws_sns_topic_subscription" "email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# A function crashed or ran out of time. Errors the code handles itself, such as
# an unreachable Gemini, are counted by the server error alarm below.
resource "aws_cloudwatch_metric_alarm" "lambda_errors" {
  for_each = local.functions

  alarm_name          = "${var.project}-${each.key}-errors"
  alarm_description   = "The ${each.key} function crashed or timed out."
  namespace           = "AWS/Lambda"
  metric_name         = "Errors"
  dimensions          = { FunctionName = aws_lambda_function.api[each.key].function_name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "lambda_throttles" {
  alarm_name          = "${var.project}-throttles"
  alarm_description   = "Requests were refused because too many functions ran at once."
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]

  metric_query {
    id          = "total"
    label       = "Throttled calls"
    expression  = "SUM(METRICS())"
    return_data = true
  }

  dynamic "metric_query" {
    for_each = local.functions

    content {
      id = metric_query.key

      metric {
        namespace   = "AWS/Lambda"
        metric_name = "Throttles"
        dimensions  = { FunctionName = aws_lambda_function.api[metric_query.key].function_name }
        stat        = "Sum"
        period      = 300
      }
    }
  }
}

resource "aws_cloudwatch_metric_alarm" "api_server_errors" {
  alarm_name          = "${var.project}-api-5xx"
  alarm_description   = "The API answered with several server errors within five minutes."
  namespace           = "AWS/ApiGateway"
  metric_name         = "5xx"
  dimensions          = { ApiId = aws_apigatewayv2_api.main.id, Stage = aws_apigatewayv2_stage.main.name }
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 5
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

# The API is public, so unusual traffic is the likeliest cause of a bill. This
# warns within the hour, while the budget can take most of a day to notice.
resource "aws_cloudwatch_metric_alarm" "api_traffic" {
  alarm_name          = "${var.project}-api-traffic"
  alarm_description   = "The API received far more requests in an hour than a demo needs."
  namespace           = "AWS/ApiGateway"
  metric_name         = "Count"
  dimensions          = { ApiId = aws_apigatewayv2_api.main.id, Stage = aws_apigatewayv2_stage.main.name }
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 5000
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

locals {
  api_dimensions = ["ApiId", aws_apigatewayv2_api.main.id, "Stage", aws_apigatewayv2_stage.main.name]

  dashboard_charts = [
    {
      title = "API requests"
      stat  = "Sum"
      metrics = [
        for metric, label in { Count = "All", "4xx" = "Refused (4xx)", "5xx" = "Failed (5xx)" } :
        concat(["AWS/ApiGateway", metric], local.api_dimensions, [{ label = label }])
      ]
    },
    {
      title   = "API response time, ms (95% are faster)"
      stat    = "p95"
      metrics = [concat(["AWS/ApiGateway", "Latency"], local.api_dimensions, [{ label = "Response time" }])]
    },
    {
      title = "Function calls"
      stat  = "Sum"
      metrics = [
        for name, _ in local.functions :
        ["AWS/Lambda", "Invocations", "FunctionName", aws_lambda_function.api[name].function_name, { label = name }]
      ]
    },
    {
      title = "Function duration, ms (95% are faster)"
      stat  = "p95"
      metrics = [
        for name, _ in local.functions :
        ["AWS/Lambda", "Duration", "FunctionName", aws_lambda_function.api[name].function_name, { label = name }]
      ]
    },
    {
      title = "Function errors and throttles"
      stat  = "Sum"
      metrics = flatten([
        for name, _ in local.functions : [
          for metric in ["Errors", "Throttles"] :
          { row = ["AWS/Lambda", metric, "FunctionName", aws_lambda_function.api[name].function_name, { label = "${name}: ${lower(metric)}" }] }
        ]
      ])[*].row
    },
    {
      title = "Table capacity used"
      stat  = "Sum"
      metrics = [
        for metric, label in { ConsumedReadCapacityUnits = "Read", ConsumedWriteCapacityUnits = "Write" } :
        ["AWS/DynamoDB", metric, "TableName", aws_dynamodb_table.transactions.name, { label = label }]
      ]
    },
  ]
}

resource "aws_cloudwatch_dashboard" "main" {
  dashboard_name = var.project

  dashboard_body = jsonencode({
    widgets = [
      for i, chart in local.dashboard_charts : {
        type   = "metric"
        x      = (i % 2) * 12
        y      = floor(i / 2) * 6
        width  = 12
        height = 6
        properties = {
          title   = chart.title
          region  = var.region
          view    = "timeSeries"
          stat    = chart.stat
          period  = 300
          metrics = chart.metrics
        }
      }
    ]
  })
}
