import { createSummaryHandler } from "../handlers";
import { repository } from "./repository";

export const handler = createSummaryHandler(repository);
