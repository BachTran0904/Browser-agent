import swaggerJsdoc from 'swagger-jsdoc';
const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Stagehand Browser Agent API',
            version: '1.0.0',
            description: 'API cho Browser Automation sử dụng Stagehand.dev với Clean Architecture',
        },
        tags: [
            {
                name: 'Invoice',
                description: 'API tự động download hóa đơn từ các hệ thống khác nhau',
            },
            {
                name: 'Automation',
                description: 'API automation tasks với Stagehand',
            },
            {
                name: 'S3',
                description: 'API quản lý files trên AWS S3',
            },
            {
                name: 'Information',
                description: 'API cung cấp thông tin và tra cứu thông tin phạt nguội',
            },
        ],
        servers: [
            {
                url: 'http://localhost:3000',
                description: 'Development server',
            },
        ],
        components: {
            schemas: {
                TaskRequest: {
                    type: 'object',
                    required: ['url', 'instructions'],
                    properties: {
                        url: {
                            type: 'string',
                            description: 'URL website cần automation',
                            example: 'https://docs.stagehand.dev/reference/introduction',
                        },
                        instructions: {
                            type: 'array',
                            items: {
                                type: 'string',
                            },
                            description: 'Danh sách các instruction để thực hiện',
                            example: [
                                'Click the search box',
                                'Type "Tell me in one sentence why I should use Stagehand" into the search box',
                                'Click the suggestion to use AI',
                            ],
                        },
                        extractSchema: {
                            type: 'object',
                            description: 'Zod schema để extract data (optional)',
                            example: {
                                text: 'string',
                            },
                        },
                        extractInstruction: {
                            type: 'string',
                            description: 'Instruction để extract data từ page',
                            example: 'extract the text of the AI suggestion from the search results',
                        },
                    },
                },
                TaskResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của task',
                        },
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                        },
                        data: {
                            type: 'object',
                            properties: {
                                extractedText: {
                                    type: 'string',
                                    description: 'Dữ liệu được extract từ website',
                                },
                                executionTimeMs: {
                                    type: 'number',
                                    description: 'Thời gian thực hiện task (milliseconds)',
                                },
                                actionsPerformed: {
                                    type: 'array',
                                    items: {
                                        type: 'string',
                                    },
                                    description: 'Danh sách actions đã thực hiện',
                                },
                            },
                        },
                        error: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo lỗi',
                                },
                                code: {
                                    type: 'string',
                                    description: 'Mã lỗi',
                                },
                            },
                        },
                    },
                },
                InvoiceRequest: {
                    type: 'object',
                    required: ['containerCode'],
                    properties: {
                        containerCode: {
                            type: 'string',
                            description: 'Mã container/booking/bill',
                            example: 'TRHU4249670',
                        },
                        taxCode: {
                            type: 'string',
                            description: 'Mã số thuế (mặc định là dấu cách)',
                            example: ' ',
                        },
                        targetAmount: {
                            type: 'number',
                            description: 'Tổng tiền hóa đơn cần tìm (mặc định 840000)',
                            example: 840000,
                        }
                    },
                },
                EportSearchRequest: {
                    type: 'object',
                    required: ['billOfLading'],
                    properties: {
                        billOfLading: {
                            type: 'string',
                            description: 'Số lệnh',
                            example: '2505300033',
                        },
                    },
                },
                InvoiceResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của task',
                        },
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                        },
                        traceId: {
                            type: 'string',
                            description: 'Trace ID for observability (optional)',
                        },
                        data: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo kết quả',
                                },
                                downloadStarted: {
                                    type: 'boolean',
                                    description: 'PDF download đã bắt đầu hay chưa',
                                },
                                invoiceFound: {
                                    type: 'boolean',
                                    description: 'Có tìm thấy hóa đơn hay không',
                                },
                                containerCode: {
                                    type: 'string',
                                    description: 'Mã container được xử lý',
                                },
                                targetAmount: {
                                    type: 'string',
                                    description: 'Số tiền mục tiêu đã format',
                                },
                                executionTimeMs: {
                                    type: 'number',
                                    description: 'Thời gian thực hiện (milliseconds)',
                                },
                            },
                        },
                        error: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo lỗi',
                                },
                                code: {
                                    type: 'string',
                                    description: 'Mã lỗi',
                                },
                            },
                        },
                    },
                },
                EportSearchResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của task',
                        },
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                        },
                        traceId: {
                            type: 'string',
                            description: 'Trace ID for observability (optional)',
                        },
                        data: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo kết quả',
                                },
                                billOfLading: {
                                    type: 'string',
                                    description: 'Số vận đơn được tra cứu',
                                },
                                containers: {
                                    type: 'array',
                                    items: {
                                        type: 'object',
                                        properties: {
                                            containerNumber: { type: 'string', description: 'Số Container' },
                                            shippingLine: { type: 'string', description: 'Hãng tàu' },
                                        }
                                    },
                                    description: 'Danh sách container tìm được',
                                },
                                executionTimeMs: {
                                    type: 'number',
                                    description: 'Thời gian thực hiện (milliseconds)',
                                },
                            },
                        },
                        error: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo lỗi',
                                },
                                code: {
                                    type: 'string',
                                    description: 'Mã lỗi',
                                },
                            },
                        },
                    },
                },
                Get3DLoadingRequest: {
                    type: 'object',
                    properties: {
                        web: {
                            type: 'string',
                            description: 'URL của trang web cần lấy dữ liệu 3D Loading (optional)',
                            example: 'https://panasonic.smartlogvn.com/index.html#/giam-sat/dock',
                        },
                        day_begin: {
                            type: 'string',
                            format: 'date',
                            description: 'Ngày bắt đầu lấy dữ liệu (DD/MM/YYYY)',
                            example: '02/01/2025',
                        },
                        day_end: {
                            type: 'string',
                            format: 'date',
                            description: 'Ngày kết thúc lấy dữ liệu (DD/MM/YYYY)',
                            example: '02/01/2025',
                        },
                    },
                    required: ['day_begin', 'day_end'],
                },
                Get3DLoadingResponse: {
                    type: 'object',
                    properties: {
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        },
                        traceId: {
                            type: 'string',
                            description: 'Trace ID for observability',
                            example: 'trace-a1b2c3d4-e5f6-7890',
                        },
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của request',
                            example: true,
                        },
                        data: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo kết quả',
                                    example: '3D Loading data retrieved successfully',
                                },
                                executionTimeMs: {
                                    type: 'number',
                                    description: 'Thời gian thực hiện (milliseconds)',
                                    example: 1500,
                                },
                                total_rows: {
                                    type: 'string',
                                    description: 'Tổng số hàng đã xử lý',
                                    example: '100',
                                },
                                rows_with_button: {
                                    type: 'string',
                                    description: 'Số hàng có nút tải xuống',
                                    example: '80',
                                },
                                percentage: {
                                    type: 'number',
                                    description: 'Tỷ lệ phần trăm hoàn thành',
                                    example: 80.5,
                                },
                            },
                            required: ['message', 'executionTimeMs', 'total_rows', 'rows_with_button', 'percentage'],
                        },
                        error: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo lỗi nếu có',
                                    example: 'An error occurred while processing the request',
                                },
                                code: {
                                    type: 'string',
                                    description: 'Mã lỗi nếu có',
                                    example: 'INTERNAL_ERROR',
                                },
                            },
                        },
                    },
                    required: ['taskId', 'success', 'data'],
                },
                MisaInvoiceResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của task',
                        },
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                        },
                        result: {
                            type: 'object',
                            properties: {
                                success: {
                                    type: 'boolean',
                                    description: 'Trạng thái thành công của automation',
                                },
                                message: {
                                    type: 'string',
                                    description: 'Thông báo kết quả',
                                },
                                downloadStarted: {
                                    type: 'boolean',
                                    description: 'PDF download đã bắt đầu hay chưa',
                                },
                                invoiceFound: {
                                    type: 'boolean',
                                    description: 'Có tìm thấy hóa đơn hay không',
                                },
                                queryCode: {
                                    type: 'string',
                                    description: 'Mã tra cứu được xử lý',
                                },
                            },
                        },
                        timestamp: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Thời gian thực hiện task',
                        },
                    },
                },
                S3FileExistsResponse: {
                    type: 'object',
                    properties: {
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        },
                        traceId: {
                            type: 'string',
                            description: 'Trace ID for observability',
                            example: 'trace-a1b2c3d4-e5f6-7890',
                        },
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của request',
                            example: true,
                        },
                        data: {
                            type: 'object',
                            properties: {
                                key: {
                                    type: 'string',
                                    description: 'Key của file trong S3',
                                    example: 'invoices/2024/01/invoice-123.pdf',
                                },
                                exists: {
                                    type: 'boolean',
                                    description: 'File có tồn tại trên S3 hay không',
                                    example: true,
                                },
                            },
                            required: ['key', 'exists'],
                        },
                    },
                    required: ['taskId', 'traceId', 'success', 'data'],
                },
                S3PresignedUrlRequest: {
                    type: 'object',
                    required: ['key'],
                    properties: {
                        key: {
                            type: 'string',
                            description: 'Key của file trong S3 bucket',
                            example: 'invoices/2024/01/invoice-123.pdf',
                        },
                        expirationHours: {
                            type: 'number',
                            description: 'Số giờ presigned URL có hiệu lực (mặc định 12 giờ)',
                            example: 24,
                            minimum: 1,
                            maximum: 168,
                        },
                    },
                },
                S3PresignedUrlResponse: {
                    type: 'object',
                    properties: {
                        taskId: {
                            type: 'string',
                            description: 'ID duy nhất của task',
                            example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                        },
                        traceId: {
                            type: 'string',
                            description: 'Trace ID for observability',
                            example: 'trace-a1b2c3d4-e5f6-7890',
                        },
                        success: {
                            type: 'boolean',
                            description: 'Trạng thái thành công của request',
                            example: true,
                        },
                        data: {
                            type: 'object',
                            properties: {
                                key: {
                                    type: 'string',
                                    description: 'Key của file trong S3',
                                    example: 'invoices/2024/01/invoice-123.pdf',
                                },
                                presignedUrl: {
                                    type: 'string',
                                    description: 'Presigned URL để download file',
                                    example: 'https://stm-ocr-docs.s3.ap-southeast-1.amazonaws.com/invoices/2024/01/invoice-123.pdf?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=...',
                                },
                                expiresAt: {
                                    type: 'string',
                                    format: 'date-time',
                                    description: 'Thời gian hết hạn của presigned URL',
                                    example: '2024-01-15T12:00:00.000Z',
                                },
                                expirationHours: {
                                    type: 'number',
                                    description: 'Số giờ có hiệu lực',
                                    example: 12,
                                },
                            },
                            required: ['key', 'presignedUrl', 'expiresAt', 'expirationHours'],
                        },
                    },
                    required: ['taskId', 'traceId', 'success', 'data'],
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false,
                        },
                        error: {
                            type: 'object',
                            properties: {
                                message: {
                                    type: 'string',
                                    description: 'Thông báo lỗi',
                                },
                                code: {
                                    type: 'string',
                                    description: 'Mã lỗi',
                                },
                            },
                        },
                    },
                },
            },
        },
    },
    apis: [
        // Development paths (TypeScript)
        './src/presentation/routes/*.ts',
        './src/presentation/controllers/*.ts',
        // Production paths (JavaScript compiled)
        './dist/presentation/routes/*.js',
        './dist/presentation/controllers/*.js'
    ], // Path to the API routes and controllers files
};
export const swaggerSpec = swaggerJsdoc(options);
//# sourceMappingURL=swagger.js.map