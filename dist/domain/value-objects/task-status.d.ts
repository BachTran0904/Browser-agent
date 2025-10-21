export declare const TaskStatus: {
    readonly PENDING: "pending";
    readonly RUNNING: "running";
    readonly COMPLETED: "completed";
    readonly FAILED: "failed";
};
export type TaskStatus = typeof TaskStatus[keyof typeof TaskStatus];
export declare function isValidTaskStatus(status: string): status is TaskStatus;
export declare function getTaskStatusDisplayName(status: TaskStatus): string;
//# sourceMappingURL=task-status.d.ts.map