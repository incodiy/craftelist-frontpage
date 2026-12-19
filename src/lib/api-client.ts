import createClient from "openapi-fetch";
import type { paths } from "../types/api";
import { readApiBaseUrl } from "./env";

export function createPublicApiClient(baseUrl?: string) {
  return createClient<paths>({
    baseUrl: baseUrl ?? readApiBaseUrl(),
  });
}
