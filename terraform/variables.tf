variable "region" {
  description = "AWS region for everything except CloudFront, which is global."
  type        = string
  default     = "us-east-1"
}

variable "project" {
  description = "Starts the name of every resource."
  type        = string
  default     = "finsight-demo"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,24}$", var.project))
    error_message = "Use 3 to 25 lowercase letters, digits and hyphens, starting with a letter."
  }
}

variable "alert_email" {
  description = "Receives budget and alarm emails. AWS asks this address to confirm the alarm subscription."
  type        = string

  validation {
    condition     = can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", var.alert_email))
    error_message = "Enter an email address."
  }

  # Stops a deployment whose alerts would reach nobody.
  validation {
    condition     = !can(regex("(?i)@example\\.|placeholder|^you@", var.alert_email))
    error_message = "This is the address from the example file. Enter your own."
  }
}

variable "vpc_cidr" {
  description = "Address range of the VPC."
  type        = string
  default     = "10.42.0.0/16"
}

# Only the name. The key itself is created by hand and must never be put in a
# variable, because Terraform would write it to the state file.
variable "gemini_key_parameter" {
  description = "Name of the SSM SecureString that holds the Gemini API key."
  type        = string
  default     = "/finsight-demo/gemini-api-key"

  validation {
    condition     = can(regex("^/[A-Za-z0-9_./-]+$", var.gemini_key_parameter))
    error_message = "Enter the parameter's name, such as /finsight-demo/gemini-api-key. Never enter the key itself."
  }
}

variable "gemini_model" {
  description = "Gemini model. Supported models: https://ai.google.dev/gemini-api/docs/models"
  type        = string
  default     = "gemini-helium"
}

variable "reserved_concurrency" {
  description = <<-EOT
    Most copies of each function that may run at once. -1 sets no limit.
    AWS refuses any other value unless enough of the account's quota stays
    unreserved, so keep -1 on a new account, whose quota is only 10.
  EOT
  type = object({
    transactions = optional(number, -1)
    summary      = optional(number, -1)
    analyze      = optional(number, -1)
  })
  default = {}
}

variable "api_throttling" {
  description = "Requests per second and burst, shared by all routes except /analyze. Loading demo data sends about 100 requests, so keep the burst near 100."
  type        = object({ rate = number, burst = number })
  default     = { rate = 20, burst = 100 }
}

variable "analyze_throttling" {
  description = "The same for POST /analyze. 0.1 is one request every ten seconds. Each can take over 20 seconds, so a higher rate could use most of the 10 functions a new account may run at once."
  type        = object({ rate = number, burst = number })
  default     = { rate = 0.1, burst = 2 }
}

variable "cors_allowed_origins" {
  description = <<-EOT
    Sites whose pages may call the API directly. The app doesn't need this:
    CloudFront serves the page and the API from one address. Empty means no
    other site may read the API.
  EOT
  type        = list(string)
  default     = []

  validation {
    condition     = alltrue([for origin in var.cors_allowed_origins : can(regex("^https://[^/*]+$", origin))])
    error_message = "List exact https:// origins without a path or a wildcard."
  }
}

variable "log_retention_days" {
  description = "Days to keep logs."
  type        = number
  default     = 7
}

variable "monthly_budget_usd" {
  description = "Monthly budget in US dollars. It sends emails and does not stop spending."
  type        = number
  default     = 5
}
