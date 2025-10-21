import { TaskStatus } from '../value-objects/task-status.js';
export class BrowserTask {
    props;
    constructor(props) {
        this.props = { ...props };
    }
    get id() {
        return this.props.id;
    }
    get description() {
        return this.props.description;
    }
    get targetUrl() {
        return this.props.targetUrl;
    }
    get status() {
        return this.props.status;
    }
    get result() {
        return this.props.result;
    }
    get errorMessage() {
        return this.props.errorMessage;
    }
    get createdAt() {
        return this.props.createdAt;
    }
    get completedAt() {
        return this.props.completedAt;
    }
    get url() {
        return this.props.url;
    }
    get instructions() {
        return this.props.instructions;
    }
    get extractInstruction() {
        return this.props.extractInstruction;
    }
    get extractSchema() {
        return this.props.extractSchema;
    }
    get updatedAt() {
        return this.props.updatedAt;
    }
    // Business methods
    markAsCompleted(result) {
        this.props.status = TaskStatus.COMPLETED;
        this.props.result = result;
        this.props.completedAt = new Date();
    }
    markAsFailed(errorMessage) {
        this.props.status = TaskStatus.FAILED;
        this.props.errorMessage = errorMessage;
        this.props.completedAt = new Date();
    }
    markAsRunning() {
        this.props.status = TaskStatus.RUNNING;
    }
    isCompleted() {
        return this.props.status === TaskStatus.COMPLETED;
    }
    isFailed() {
        return this.props.status === TaskStatus.FAILED;
    }
    isRunning() {
        return this.props.status === TaskStatus.RUNNING;
    }
    withStatus(newStatus) {
        return new BrowserTask({
            ...this.props,
            status: newStatus,
            updatedAt: new Date()
        });
    }
    isPending() {
        return this.props.status === TaskStatus.PENDING;
    }
}
//# sourceMappingURL=browser-task.js.map