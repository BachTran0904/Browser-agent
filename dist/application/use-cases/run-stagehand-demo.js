import { ValidationError, BrowserAutomationError } from '../../shared/errors/base-error.js';
import { z } from 'zod';
import { Success, Failure } from '../../shared/types/result.js';
// Input validation schema
const RunStagehandDemoInputSchema = z.object({
    searchQuery: z.string().optional().default("Tell me in one sentence why I should use Stagehand"),
    targetUrl: z.string().url().optional().default("https://docs.stagehand.dev/reference/introduction"),
});
export class RunStagehandDemoUseCase {
    browserAgent;
    logger;
    constructor({ browserAgent, logger }) {
        this.browserAgent = browserAgent;
        this.logger = logger;
    }
    async execute(input = {}) {
        try {
            const validatedInput = RunStagehandDemoInputSchema.parse(input);
            await this.browserAgent.navigateTo(validatedInput.targetUrl);
            this.logger.debug('Clicking search box');
            await this.browserAgent.act("Click the search box");
            // Observe and plan the search action
            this.logger.debug('Observing search action', { query: validatedInput.searchQuery });
            const actions = await this.browserAgent.observe(`Type '${validatedInput.searchQuery}' into the search box`);
            if (actions.length === 0) {
                throw new BrowserAutomationError("No actions observed for search box interaction");
            }
            const action = actions[0];
            if (!action) {
                throw new BrowserAutomationError("First action is undefined");
            }
            // Execute the observed action
            this.logger.debug('Executing observed action', { action: action.description });
            await this.browserAgent.waitForTimeout(1000);
            await this.browserAgent.act(action);
            // Wait and click AI suggestion
            this.logger.debug('Clicking AI suggestion');
            await this.browserAgent.waitForTimeout(1000);
            await this.browserAgent.act("Click the suggestion to use AI");
            await this.browserAgent.waitForTimeout(5000);
            // Extract data from search results
            this.logger.debug('Extracting AI suggestion text');
            const extractedData = await this.browserAgent.extract("extract the text of the AI suggestion from the search results", z.object({
                text: z.string(),
            }));
            return Success({
                extractedText: extractedData.text,
                searchQuery: validatedInput.searchQuery,
                targetUrl: validatedInput.targetUrl,
            });
        }
        catch (error) {
            if (error instanceof z.ZodError) {
                const validationError = new ValidationError(`Invalid input: ${error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')}`);
                return Failure(validationError);
            }
            return Failure(error instanceof Error ? error : new Error(String(error)));
        }
    }
}
//# sourceMappingURL=run-stagehand-demo.js.map