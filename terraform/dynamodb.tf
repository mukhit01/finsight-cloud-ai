resource "aws_dynamodb_table" "transactions" {
  name         = "${var.project}-transactions"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "userId"
  range_key    = "transactionId"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "transactionId"
    type = "S"
  }

  # Billed by table size, so it costs next to nothing here.
  point_in_time_recovery {
    enabled = true
  }
}
