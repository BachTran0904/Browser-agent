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

export class BrowserTask {
  private props: BrowserTaskProps;

  constructor(props: BrowserTaskProps) {
    this.props = { ...props };
  }

  get id(): string {
    return this.props.id;
  }

  get description(): string {
    return this.props.description;
  }

  get targetUrl(): string {
    return this.props.targetUrl;
  }

  get status(): TaskStatus {
    return this.props.status;
  }

  get result(): string | undefined {
    return this.props.result;
  }

  get errorMessage(): string | undefined {
    return this.props.errorMessage;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get completedAt(): Date | undefined {
    return this.props.completedAt;
  }

  get url(): string {
    return this.props.url;
  }

  get instructions(): string[] {
    return this.props.instructions;
  }

  get extractInstruction(): string | undefined {
    return this.props.extractInstruction;
  }

  get extractSchema(): any | undefined {
    return this.props.extractSchema;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  // Business methods
  markAsCompleted(result: string): void {
    this.props.status = TaskStatus.COMPLETED;
    this.props.result = result;
    this.props.completedAt = new Date();
  }

  markAsFailed(errorMessage: string): void {
    this.props.status = TaskStatus.FAILED;
    this.props.errorMessage = errorMessage;
    this.props.completedAt = new Date();
  }

  markAsRunning(): void {
    this.props.status = TaskStatus.RUNNING;
  }

  isCompleted(): boolean {
    return this.props.status === TaskStatus.COMPLETED;
  }

  isFailed(): boolean {
    return this.props.status === TaskStatus.FAILED;
  }

  isRunning(): boolean {
    return this.props.status === TaskStatus.RUNNING;
  }

  withStatus(newStatus: TaskStatus): BrowserTask {
    return new BrowserTask({
      ...this.props,
      status: newStatus,
      updatedAt: new Date()
    });
  }

  isPending(): boolean {
    return this.props.status === TaskStatus.PENDING;
  }
} 