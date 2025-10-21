import type { ConstructorParams } from "@browserbasehq/stagehand";
import { LangfuseClient } from "../infrastructure/observability/langfuse-client";
import { PinoLogger } from "../infrastructure/logger/pino-logger";
declare const logger: PinoLogger;
declare const observabilityClient: LangfuseClient;
declare const StagehandConfig: ConstructorParams;
export default StagehandConfig;
export { observabilityClient, logger };
//# sourceMappingURL=stagehand-config.d.ts.map