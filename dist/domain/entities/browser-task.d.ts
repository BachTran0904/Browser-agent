import { TaskStatus } from '../value-objects/task-status';
export interface BrowserTaskProps {
    id: string;
    description: string;
    targetUrl: string;
    status: TaskStatus;
    result?: string;
    errorMessage?: string;
    createdAt: Date;
    completedAt?: Date;
    url: string;
    instructions: string[];
    extractInstruction?: string;
    extractSchema?: any;
    updatedAt: Date;
}
export declare class BrowserTask {
    private props;
    constructor(props: BrowserTaskProps);
    get id(): string;
    get description(): string;
    get targetUrl(): string;
    get status(): TaskStatus;
    get result(): string | undefined;
    get errorMessage(): string | undefined;
    get createdAt(): Date;
    get completedAt(): Date | undefined;
    get url(): string;
    get instructions(): string[];
    get extractInstruction(): string | undefined;
    get extractSchema(): any | undefined;
    get updatedAt(): Date;
    markAsCompleted(result: string): void;
    markAsFailed(errorMessage: string): void;
    markAsRunning(): void;
    isCompleted(): boolean;
    isFailed(): boolean;
    isRunning(): boolean;
    withStatus(newStatus: TaskStatus): BrowserTask;
    isPending(): boolean;
}
//# sourceMappingURL=browser-task.d.ts.map