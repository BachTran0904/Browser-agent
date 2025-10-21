import express, { Router } from 'express';
import { Get3DLoadingController } from '../controllers/3d-loading-controller';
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

const router: express.Router = Router();

export function create3DLoadingRoutes(stagehandAgent: StagehandAgent): Router {
  const controller = new Get3DLoadingController(stagehandAgent);

  // POST /api/Auto3DLoading/download
  router.post('/download', controller.handle3DLoading.bind(controller));
  
  return router;
}

export default router; 