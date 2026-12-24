import { createTransactionsHandler } from "../handlers";
import { repository } from "./repository";

export const handler = createTransactionsHandler(repository);
