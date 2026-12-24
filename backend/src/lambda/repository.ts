import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { createDynamoRepository } from "../repositories/dynamo";

const tableName = process.env.TABLE_NAME;
if (!tableName) throw new Error("TABLE_NAME is not set.");

/**
 * Created once per Lambda instance and reused between requests. The region and
 * credentials come from the function's own role, never from the code.
 */
const client = new DynamoDBClient({
  // Fail before the function's own time limit if the table can't be reached.
  requestHandler: { connectionTimeout: 1000, requestTimeout: 3000 },
});

export const repository = createDynamoRepository(
  DynamoDBDocumentClient.from(client),
  tableName,
);
