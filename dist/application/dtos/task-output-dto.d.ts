export interface TaskOutputDto {
    taskId: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    result?: {
        navigatedTo?: string;
        actionsExecuted?: string[];
        extractedData?: any;
    };
    errorMessage?: string;
    createdAt?: Date;
    completedAt?: Date;
}
export interface StagehandDemoOutputDto extends TaskOutputDto {
    extractedText: string;
    searchQuery?: string;
    actionsPerformed?: string[];
}
//# sourceMappingURL=task-output-dto.d.ts.map