export const TaskStatus = {
    PENDING: 'pending',
    RUNNING: 'running',
    COMPLETED: 'completed',
    FAILED: 'failed',
};
// Helper functions for TaskStatus
export function isValidTaskStatus(status) {
    return Object.values(TaskStatus).includes(status);
}
export function getTaskStatusDisplayName(status) {
    const displayNames = {
        [TaskStatus.PENDING]: 'Pending',
        [TaskStatus.RUNNING]: 'Running',
        [TaskStatus.COMPLETED]: 'Completed',
        [TaskStatus.FAILED]: 'Failed',
    };
    return displayNames[status];
}
//# sourceMappingURL=task-status.js.map