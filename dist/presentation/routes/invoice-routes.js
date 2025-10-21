import { Router } from 'express';
import { InvoiceController } from '../controllers/invoice-controller.js';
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
 *     summary: Tra cứu container từ ePort Cảng Thạnh Phước
 *     description: Tự động tra cứu thông tin container từ hệ thống ePort bằng số lệnh
 *     tags: [Invoice]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/EportSearchRequest'
 *     responses:
 *       200:
 *         description: Kết quả tra cứu container
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/EportSearchResponse'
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
const router = Router();
// Factory function để tạo controller với dependencies
export function createInvoiceRoutes(stagehandAgent) {
    const controller = new InvoiceController(stagehandAgent);
    // POST /api/invoices/caimep/download
    router.post('/caimep/download', controller.handleCaimepDownload.bind(controller));
    // POST /api/invoices/catlai/download
    router.post('/catlai/download', controller.handleCatlaiDownload.bind(controller));
    // POST /api/invoices/thanhphuoc/download
    router.post('/thanhphuoc/download', controller.handleEportSearch.bind(controller));
    // POST /api/invoices/eport/download
    router.post('/eport/download', controller.handleEportInvoiceDownload.bind(controller));
    // POST /api/invoices/misa/download
    router.post('/misa/download', controller.handleMisaDownload.bind(controller));
    // POST /api/invoices/tcit/download
    router.post('/tcit/download', controller.handleTcitInvoiceDownload.bind(controller));
    // POST /api/invoices/vnpt/download
    router.post('/vnpt/download', controller.handleVNPTDownload.bind(controller));
    return router;
}
export default router;
//# sourceMappingURL=invoice-routes.js.map