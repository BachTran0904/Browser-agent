import express, { Router } from 'express';
import { InvoiceController } from '../controllers/invoice-controller';
import { StagehandAgent } from '../../infrastructure/stagehand/stagehand-agent';
import { Stagehand } from '@browserbasehq/stagehand';
import { observabilityClient } from '@/config/stagehand-config';

/**
 * @swagger
 * /api/invoices/caimep/download:
 *   post:
 *     summary: Download hóa đơn từ Cai Mep
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống Cai Mep
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/InvoiceRequest'
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/thanhphuoc/download:
 *   post:
 *     summary: Tra cứu và tải hóa đơn từ ePort Cảng Thạnh Phước
 *     description: Tự động tra cứu thông tin hóa đơn từ hệ thống ePort và tải PDF hóa đơn
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - orderNo
 *             properties:
 *               orderNo:
 *                 type: string
 *                 description: Số lệnh để tra cứu
 *                 example: "2505300033"
 *     responses:
 *       200:
 *         description: Kết quả tra cứu và tải hóa đơn
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/catlai/download:
 *   post:
 *     summary: Download hóa đơn từ Cát Lái
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống CLEIR Cát Lái
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               queryCode:
 *                 type: string
 *                 description: Mã tra cứu hoá đơn
 *                 example: "C2596JFBDH"
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/eport/download:
 *   post:
 *     summary: Download hóa đơn điện tử từ ePort
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống ePort Saigon Newport
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoiceNumber
 *             properties:
 *               invoiceNumber:
 *                 type: string
 *                 description: Số hóa đơn cần tải (ví dụ 00012181)
 *                 example: "00012181"
 *               site:
 *                 type: string
 *                 description: Mã site thanh toán (mặc định TCTT)
 *                 example: "TCTT"
 *               template:
 *                 type: string
 *                 description: Mẫu số hoá đơn (mặc định 1/003)
 *                 example: "1/003"
 *               code:
 *                 type: string
 *                 description: Ký hiệu hoá đơn (mặc định C25TCC)
 *                 example: "C25TCC"
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/misa/download:
 *   post:
 *     summary: Download hóa đơn từ hệ thống cung cấp hoá đơn điện tử Misa
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống hoá đơn điện tử Misa
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               queryCode:
 *                 type: string
 *                 description: Mã tra cứu hoá đơn
 *                 example: N7HKFK68_23W
 *               
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MisaInvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/tcit/download:
 *   post:
 *     summary: Download hóa đơn điện tử từ ePort TCIT
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống ePort TCIT
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - invoiceNumber
 *             properties:
 *               invoiceNumber:
 *                 type: string
 *                 description: Số hóa đơn cần tải (ví dụ 00016957)
 *                 example: "00016957"
 *               site:
 *                 type: string
 *                 description: Mã site thanh toán (nếu có)
 *                 example: "TCIT"
 *               template:
 *                 type: string
 *                 description: Mẫu số hoá đơn (nếu có)
 *                 example: "1/001"
 *               code:
 *                 type: string
 *                 description: Ký hiệu hoá đơn (nếu có)
 *                 example: "C25THT"
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/InvoiceResponse'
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

/**
 * @swagger
 * /api/invoices/vnpt/download:
 *   post:
 *     summary: Download hóa đơn từ hệ thống cung cấp hoá đơn điện tử VNPT
 *     description: Tự động tìm và tải hóa đơn PDF từ hệ thống hoá đơn điện tử VNPT
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               queryCode:
 *                 type: string
 *                 description: Mã tra cứu hoá đơn
 *                 example: INV20250522C142531
 *               
 *     responses:
 *       200:
 *         description: Kết quả thực hiện tác vụ
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/VNPTInvoiceResponse'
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

// Helper: create a fresh StagehandAgent (new page) per request to avoid shared-state conflicts
async function createScopedAgent(stagehand: Stagehand, traceId?: string): Promise<StagehandAgent> {
  const context = (stagehand as any).context ?? stagehand.page.context();
  const page = await context.newPage();
  const agent = new StagehandAgent(page as any, observabilityClient, stagehand);
  if (traceId) agent.setCurrentTraceId(traceId);
  return agent;
}

// Factory function để tạo routes với Stagehand singleton nhưng agent per-request
export function createInvoiceRoutes(stagehand: Stagehand): Router {
  // POST /api/invoices/caimep/download
  router.post('/caimep/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleCaimepDownload(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/catlai/download
  router.post('/catlai/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleCatlaiDownload(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/thanhphuoc/download
  router.post('/thanhphuoc/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleEportSearch(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/eport/download
  router.post('/eport/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleEportInvoiceDownload(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/misa/download
  router.post('/misa/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleMisaDownload(req, res);
    } catch (error) {
      const err = error as any;
      const message = err?.message || 'Unknown error';
      const stack = err?.stack;
      const traceId = (req as any).traceId;
      console.error({ route: 'misa/download', traceId, message, stack });
      if (!res.headersSent) {
        res.status(500).json({ success: false, route: 'misa/download', traceId, message });
      }
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/tcit/download
  router.post('/tcit/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleTcitInvoiceDownload(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  // POST /api/invoices/vnpt/download
  router.post('/vnpt/download', async (req, res) => {
    const agent = await createScopedAgent(stagehand, req.traceId);
    const controller = new InvoiceController(agent);
    try {
      await controller.handleVNPTDownload(req, res);
    } finally {
      try { await agent.getUnderlyingPage().close(); } catch { }
    }
  });

  return router;
}

export default router;