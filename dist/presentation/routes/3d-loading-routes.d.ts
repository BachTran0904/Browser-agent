import express, { Router } from 'express';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
/**
 * @swagger
 * /api/Auto3DLoading/download:
 *   post:
 *     summary: Tự động lấy data 3D Loading
 *     description: Tự động tìm kiếm và lấy data 3D Loading từ trang web STM
 *     tags: [3D Loading Data]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Get3DLoadingRequest'
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Get3DLoadingResponse'
 *       400:
 *         description: Thiếu tham số bắt buộc
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Lỗi server
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
declare const router: express.Router;
export declare function create3DLoadingRoutes(stagehandAgent: StagehandAgent): Router;
export default router;
//# sourceMappingURL=3d-loading-routes.d.ts.map