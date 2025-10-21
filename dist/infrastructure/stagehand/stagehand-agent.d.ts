import { Page } from '@browserbasehq/stagehand';
import { IBrowserAgent, ActionPayload } from '../../application/interfaces/ibrowser-agent';
import { IObservabilityClient } from '../../application/interfaces/iobservability-client';
import { z } from 'zod';
import { Locator } from '@playwright/test';
export declare class StagehandAgent implements IBrowserAgent {
    private page;
    private observabilityClient;
    private currentTraceId?;
    private stagehand;
    constructor(page: Page, observabilityClient?: IObservabilityClient, stagehand?: any);
    setCurrentTraceId(traceId: string): void;
    getPage(): Page;
    content(): Promise<string>;
    navigateTo(url: string): Promise<void>;
    openNewTab(url: string): Promise<void>;
    act(payload: ActionPayload | string): Promise<void>;
    observe(instruction: string): Promise<ActionPayload[]>;
    extract<T extends z.ZodTypeAny>(instruction: string, schema: T, _selector?: string): Promise<z.infer<T>>;
    waitForTimeout(ms: number): Promise<void>;
    waitForLoadState(ms: string): Promise<void>;
    locator(selector: string): Promise<Locator>;
    waitForEvent(event: string): Promise<any>;
    solveCaptchaImage(target?: string): Promise<string>;
    captchaBreaker(screenshot: any): Promise<string>;
    getUnderlyingPage(): Page;
    getStagehand(): any;
    waitForSelector(selector: string, options?: {
        timeout?: number;
    }): Promise<void>;
}
//# sourceMappingURL=stagehand-agent.d.ts.map