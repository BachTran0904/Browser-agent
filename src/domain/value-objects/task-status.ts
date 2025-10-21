export const TaskStatus = {
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
} as const;

export type TaskStatus = typeof TaskStatus[keyof typeof TaskStatus];

// Helper functions for TaskStatus
export function isValidTaskStatus(status: string): status is TaskStatus {
  return Object.values(TaskStatus).includes(status as TaskStatus);
}

export function getTaskStatusDisplayName(status: TaskStatus): string {
  const displayNames: Record<TaskStatus, string> = {
    [TaskStatus.PENDING]: 'Pending',
    [TaskStatus.RUNNING]: 'Running',
    [TaskStatus.COMPLETED]: 'Completed',
    [TaskStatus.FAILED]: 'Failed',
  };
  
  return displayNames[status];
} 