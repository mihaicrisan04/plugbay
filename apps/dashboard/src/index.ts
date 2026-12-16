// PLACEHOLDER: the dashboard's framework is not chosen yet (see ../README.md). This only proves
// the one bridge it may use: the gateway's API through @plugbay/api-client.
import { getHealth } from "@plugbay/api-client";

/** The status line the dashboard will show for the gateway at `baseUrl`. */
export async function gatewayStatus(baseUrl: string): Promise<string> {
  try {
    const health = await getHealth(baseUrl);
    return `gateway ${health.version}: ${health.status}`;
  } catch (error) {
    return `gateway unreachable: ${error instanceof Error ? error.message : String(error)}`;
  }
}
