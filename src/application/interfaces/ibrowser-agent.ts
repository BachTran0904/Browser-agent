import { Locator } from '@playwright/test';
import { z } from 'zod';

// A generic structure for actions
export interface ActionPayload {
  description: string;
  selector?: string;
  xpath?: string | undefined;
  // Add other relevant properties if needed
}

export interface IBrowserAgent {
  content(): Promise<string>;
  navigateTo(url: string): Promise<void>;
  openNewTab(url: string): Promise<void>;
  act(payload: ActionPayload | string): Promise<void>;
  observe(instruction: string): Promise<ActionPayload[]>;
  extract<T extends z.ZodTypeAny>(instruction: string, schema: T, selector?: string): Promise<z.infer<T>>;
  waitForTimeout(ms: number): Promise<void>;
  waitForLoadState(ms: string): Promise<void>;
  locator(selector: string): Promise<Locator>;
  waitForEvent(event: string): Promise<any>;
  solveCaptchaImage(target?: string): Promise<string>;
  captchaBreaker(screenshot: any): Promise<string>;
  getStagehand(): any; // Access to underlying Stagehand instance
  getPage(): any; // Access to underlying Page instance
  waitForSelector(selector: string, options?: { timeout?: number }): Promise<void>;
}
