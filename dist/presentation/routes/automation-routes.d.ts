import express, { Router } from 'express';
import { RunStagehandDemoUseCase } from '../../application/use-cases/run-stagehand-demo';
/**
 * @swagger
 * /api/automation/demo:
 *   post:
 *     summary: Chạy demo automation với Stagehand
 *     description: Thực hiện automation demo trên trang Stagehand docs
 *     tags: [Automation]
 *     responses:
 *       200:
 *         description: Demo thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 taskId:
 *                   type: string
 *                   example: "123e4567-e89b-12d3-a456-426614174000"
 *                 data:
 *                   type: object
 *                   properties:
 *                     extractedText:
 *                       type: string
 *                       description: Text extracted từ AI suggestion
 *                     executionTimeMs:
 *                       type: number
 *                       description: Thời gian thực hiện (ms)
 *                     actionsPerformed:
 *                       type: array
 *                       items:
 *                         type: string
 *                       description: Danh sách các hành động đã thực hiện
 *       500:
 *         description: Lỗi trong quá trình automation
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: false
 *                 taskId:
 *                   type: string
 *                 error:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                     code:
 *                       type: string
 */
/**
 * @swagger
 * /api/automation/health:
 *   get:
 *     summary: Health check cho automation service
 *     description: Kiểm tra trạng thái của automation service
 *     tags: [Automation]
 *     responses:
 *       200:
 *         description: Service đang hoạt động
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Stagehand Browser Agent API is running"
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                 version:
 *                   type: string
 *                   example: "1.0.0"
 */
declare const router: express.Router;
export declare function createAutomationRoutes(stagehandDemoUseCase: RunStagehandDemoUseCase): Router;
export default router;
//# sourceMappingURL=automation-routes.d.ts.map