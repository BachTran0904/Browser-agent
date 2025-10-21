import type { ConstructorParams } from "@browserbasehq/stagehand";
import dotenv from "dotenv";
import { ConfigurationError } from "@/shared/errors/base-error";
import { AISdkClient } from "@/infrastructure/llm/aisdk-client";
import { LangfuseClient } from "@/infrastructure/observability/langfuse-client";
import { PinoLogger } from "@/infrastructure/logger/pino-logger";
import { google } from "@ai-sdk/google";
import { bedrock } from "@ai-sdk/amazon-bedrock";

dotenv.config();

function validateRequiredEnvVars(): void {
  const required = ['AWS_REGION'];
  const missing = required.filter(key => !process.env[key]);

  if (missing.length > 0) {
    throw new ConfigurationError(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
}

validateRequiredEnvVars();

// Initialize logger
const logger = new PinoLogger();

// Initialize Langfuse client for observability
const observabilityConfig: any = {
  enabled: process.env.LANGFUSE_ENABLED === 'true',
};

// Only add optional properties if they exist
if (process.env.LANGFUSE_SECRET_KEY) {
  observabilityConfig.secretKey = process.env.LANGFUSE_SECRET_KEY;
}
if (process.env.LANGFUSE_PUBLIC_KEY) {
  observabilityConfig.publicKey = process.env.LANGFUSE_PUBLIC_KEY;
}
if (process.env.LANGFUSE_HOST) {
  observabilityConfig.host = process.env.LANGFUSE_HOST;
}
if (process.env.LANGFUSE_RELEASE) {
  observabilityConfig.release = process.env.LANGFUSE_RELEASE;
}
if (process.env.LANGFUSE_ENVIRONMENT || process.env.NODE_ENV) {
  observabilityConfig.environment = process.env.LANGFUSE_ENVIRONMENT || process.env.NODE_ENV;
}

const observabilityClient = new LangfuseClient(observabilityConfig, logger);

// Initialize LLM client with observability
let llmClient: any;
switch (process.env.LLM_PROVIDER) {
  case "google": {
    const googleModel = google(process.env.GOOGLE_MODEL_ID || "models/gemini-2.0-flash-lite-preview-02-05");
    llmClient = new AISdkClient({
      model: googleModel
    });
    break;
  }
  case "bedrock":
  default: {
    const bedrockModel = bedrock(
      process.env.BEDROCK_MODEL_ID || "anthropic.claude-3-5-sonnet-20240620-v1:0"
    );
    llmClient = new AISdkClient({
      model: bedrockModel
    });
    break;
  }
}

const StagehandConfig: ConstructorParams = {
  verbose: (Number(process.env.STAGEHAND_VERBOSE) || 2) as 0 | 1 | 2,
  domSettleTimeoutMs: Number(process.env.DOM_SETTLE_TIMEOUT) || 30_000,
  llmClient,
  env: (process.env.BROWSER_ENV as 'LOCAL' | 'BROWSERBASE') || "LOCAL",
  ...(process.env.BROWSERBASE_API_KEY && { apiKey: process.env.BROWSERBASE_API_KEY }),
  ...(process.env.BROWSERBASE_PROJECT_ID && { projectId: process.env.BROWSERBASE_PROJECT_ID }),
  ...(process.env.BROWSERBASE_SESSION_ID && { browserbaseSessionID: process.env.BROWSERBASE_SESSION_ID }),
  ...(process.env.GOOGLE_GENERATIVE_AI_API_KEY && { googleApiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY }),
  ...(process.env.BEDROCK_MODEL_ID && { bedrockModelId: process.env.BEDROCK_MODEL_ID }),
  ...(process.env.GOOGLE_MODEL_ID && { googleModelId: process.env.GOOGLE_MODEL_ID }),


  browserbaseSessionCreateParams: {
    projectId: process.env.BROWSERBASE_PROJECT_ID!,
    browserSettings: {
      blockAds: true,
      viewport: {
        width: Number(process.env.BROWSER_WIDTH) || 1920,
        height: Number(process.env.BROWSER_HEIGHT) || 1080,
      },
    },
  },

  localBrowserLaunchOptions: {
    headless: process.env.BROWSER_HEADLESS !== 'false',
    viewport: {
      width: Number(process.env.BROWSER_WIDTH) || 1920,
      height: Number(process.env.BROWSER_HEIGHT) || 1080,
    },
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-setuid-sandbox',
      '--ignore-certificate-errors',
      '--disable-features=IsolateOrigins,site-per-process',
    ],
    ...(process.env.BROWSER_USE_CUSTOM_EXECUTABLE === 'true' && process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH && {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
    }),
  },
};

// Export both the config and the observability client for use in other parts of the application
export default StagehandConfig;
export { observabilityClient, logger }; 