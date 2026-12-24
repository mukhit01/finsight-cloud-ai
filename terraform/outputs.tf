output "app_url" {
  description = "Public address of the app (CloudFront)."
  value       = "https://${aws_cloudfront_distribution.main.domain_name}"
}

output "api_url" {
  description = "API address that the app uses, through CloudFront."
  value       = "https://${aws_cloudfront_distribution.main.domain_name}/${local.stage_name}"
}

output "api_gateway_url" {
  description = "The same API at API Gateway's own address, for troubleshooting."
  value       = "${aws_apigatewayv2_api.main.api_endpoint}/${local.stage_name}"
}

output "cloudfront_distribution_id" {
  description = "Needed to clear the CloudFront cache by hand."
  value       = aws_cloudfront_distribution.main.id
}

output "frontend_bucket" {
  description = "Private bucket with the page's files."
  value       = aws_s3_bucket.frontend.bucket
}

output "table_name" {
  description = "DynamoDB table with the transactions."
  value       = aws_dynamodb_table.transactions.name
}

output "function_names" {
  description = "Lambda functions."
  value       = { for name, function in aws_lambda_function.api : name => function.function_name }
}

output "gemini_key_parameter" {
  description = "SSM parameter that must hold the Gemini key. Terraform doesn't create or read it."
  value       = var.gemini_key_parameter
}

output "vpc_id" {
  description = "VPC of the Transactions and Summary functions."
  value       = aws_vpc.main.id
}

output "dashboard_url" {
  description = "CloudWatch dashboard."
  value       = "https://${var.region}.console.aws.amazon.com/cloudwatch/home?region=${var.region}#dashboards/dashboard/${aws_cloudwatch_dashboard.main.dashboard_name}"
}
