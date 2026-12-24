locals {
  # CloudFront forwards /api/* unchanged, and API Gateway takes the first part of
  # the path as the stage name. So /api/transactions reaches GET /transactions.
  stage_name = "api"

  # Must match the routes in backend/src/handlers.ts and analysis/handler.ts.
  routes = {
    "GET /transactions"         = "transactions"
    "POST /transactions"        = "transactions"
    "DELETE /transactions/{id}" = "transactions"
    "GET /summary"              = "summary"
    "POST /analyze"             = "analyze"
  }
}

resource "aws_apigatewayv2_api" "main" {
  name          = var.project
  description   = "FinSight API"
  protocol_type = "HTTP"

  dynamic "cors_configuration" {
    for_each = length(var.cors_allowed_origins) > 0 ? [1] : []

    content {
      allow_origins = var.cors_allowed_origins
      allow_methods = ["GET", "POST", "DELETE"]
      allow_headers = ["content-type"]
      max_age       = 3600
    }
  }
}

resource "aws_apigatewayv2_integration" "lambda" {
  for_each = local.functions

  api_id                 = aws_apigatewayv2_api.main.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.api[each.key].invoke_arn
  payload_format_version = "2.0"
  # The longest API Gateway allows. The analyze function gives up at 29 seconds.
  timeout_milliseconds = 30000
}

resource "aws_apigatewayv2_route" "main" {
  for_each = local.routes

  api_id    = aws_apigatewayv2_api.main.id
  route_key = each.key
  target    = "integrations/${aws_apigatewayv2_integration.lambda[each.value].id}"
}

resource "aws_apigatewayv2_stage" "main" {
  api_id      = aws_apigatewayv2_api.main.id
  name        = local.stage_name
  auto_deploy = true

  default_route_settings {
    throttling_rate_limit    = var.api_throttling.rate
    throttling_burst_limit   = var.api_throttling.burst
    detailed_metrics_enabled = false
  }

  route_settings {
    route_key                = "POST /analyze"
    throttling_rate_limit    = var.analyze_throttling.rate
    throttling_burst_limit   = var.analyze_throttling.burst
    detailed_metrics_enabled = false
  }

  # No IP addresses, transaction IDs or request contents.
  access_log_settings {
    destination_arn = aws_cloudwatch_log_group.api.arn
    format = jsonencode({
      time      = "$context.requestTime"
      requestId = "$context.requestId"
      route     = "$context.routeKey"
      status    = "$context.status"
      latencyMs = "$context.responseLatency"
      error     = "$context.integrationErrorMessage"
    })
  }

  # Settings for a route can only be added once the route exists.
  depends_on = [aws_apigatewayv2_route.main]
}

# Each route may call only its own function.
resource "aws_lambda_permission" "api" {
  for_each = local.routes

  statement_id  = replace(replace(each.key, "/[^A-Za-z]+/", "-"), "/-$/", "")
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.api[each.value].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.main.execution_arn}/${local.stage_name}/${replace(each.key, " ", "")}"
}
