
import express, { Router } from 'express';
import { InformationController } from '../controllers/information-controller';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';

/**
 * @swagger
 * /api/information/phat-nguoi:
 *   get:
 *     summary: Get Phat Nguoi information
 *     description: Retrieve Phat Nguoi information by plate number and vehicle type
 *     tags: [Information]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - plate_number
 *               - vehicle_type
 *             properties:
 *               plate_number:
 *                 type: string
 *                 description: The plate number of the vehicle
 *                 example: "51H-12345"
 *               vehicle_type:
 *                 type: string
 *                 description: The type of the vehicle
 *                 example: "1"
 *     responses:
 *       200:
 *         description: The Phat Nguoi information
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PhatNguoiResponse'
 *       400:
 *         description: Missing required parameters
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */

export function createInformationRoutes(stagehandAgent: StagehandAgent): Router {
  const router = express.Router();
  const controller = new InformationController(stagehandAgent);

  router.get('/phat-nguoi', controller.handleGetPhatNguoi.bind(controller));

  return router;
}
