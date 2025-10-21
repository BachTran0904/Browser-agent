import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { Stagehand } from '@browserbasehq/stagehand';

// Infrastructure
import StagehandConfig, { observabilityClient } from '@/config/stagehand-config';
import { StagehandAgent } from '@/infrastructure/stagehand/stagehand-agent';
import { PinoLogger, ConsoleLogger } from '@/infrastructure/logger/pino-logger';

// Security Middleware
import { createJwtAuthMiddleware } from '@/presentation/middleware/jwt-auth-middleware';

import { 
  createCorsMiddleware, 
  createSecurityHeadersMiddleware, 
  createRequestSanitizer,
  createSecurityLogger 
} from '@/presentation/middleware/security-middleware';
import { 
  handleValidationErrors,
  validateContentType 
} from '@/presentation/middleware/validation-middleware';

// Application
import { RunStagehandDemoUseCase } from '@/application/use-cases/run-stagehand-demo';

// Presentation
import { createAutomationRoutes } from '@/presentation/routes/automation-routes';
import { createInvoiceRoutes } from '@/presentation/routes/invoice-routes';
import { createInformationRoutes } from '@/presentation/routes/information-routes';
import { createS3Routes } from '@/presentation/routes/s3-routes';
import { create3DLoadingRoutes } from '@/presentation/routes/3d-loading-routes';
import { errorHandler, notFoundHandler } from '@/presentation/middleware/error-handler';
import { createLangfuseTracingMiddleware, createErrorTracingMiddleware } from '@/presentation/middleware/langfuse-tracing';
import { swaggerSpec } from '@/presentation/docs/swagger';


// Global Stagehand instance for lifecycle management
let stagehand: Stagehand | null = null;

async function createApp(): Promise<express.Application> {
    const app = express();

    // Initialize logger based on environment
    const appLogger = process.env.NODE_ENV === 'development'
        ? new ConsoleLogger()
        : new PinoLogger();

    // Security middleware (highest priority)
    const securityOptions = {
      logger: appLogger,
      environment: process.env.NODE_ENV as 'development' | 'production' | 'test',
      ...(process.env.ALLOWED_ORIGINS && { allowedOrigins: process.env.ALLOWED_ORIGINS.split(',') }),
      enableCorsCredentials: process.env.CORS_CREDENTIALS === 'true',
    };

    // Validate CORS configuration
    try {
      createCorsMiddleware(securityOptions);
    } catch (error) {
      appLogger.error('CORS configuration error', {
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }

    // Trust proxy for correct IP detection (adjust based on your setup)
    app.set('trust proxy', Number(process.env.TRUST_PROXY) || 1);

    // Apply security headers
    app.use(createSecurityHeadersMiddleware(securityOptions));
    
    // Apply CORS policy
    app.use(createCorsMiddleware(securityOptions));

    // Security logging
    app.use(createSecurityLogger(securityOptions));

    // Request sanitization (before parsing body)
    app.use(createRequestSanitizer(securityOptions));

    // Content-Type validation for POST/PUT requests
    app.use(validateContentType(['application/json', 'application/x-www-form-urlencoded']));

    // Parse JSON and URL-encoded bodies
    app.use(express.json({ 
      limit: '10mb',
      verify: (req, _res, buf) => {
        // Store raw body for potential security analysis
        (req as any).rawBody = buf;
      }
    }));
    
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Langfuse tracing middleware (before all routes)
    app.use(createLangfuseTracingMiddleware({
        logger: appLogger,
        enabled: process.env.LANGFUSE_ENABLED === 'true',
        skipPaths: ['/health', '/api-docs', '/favicon.ico'],
        includeRequestBody: true,
        includeResponseBody: false, // Disabled để avoid large responses
    }));

    // Request logging middleware (only in development)
    if (process.env.NODE_ENV === 'development') {
        app.use((req, _res, next) => {
            appLogger.info(`${req.method} ${req.path}`, {
                ip: req.ip,
                traceId: req.traceId,
            });
            next();
        });
    }

    // Swagger documentation
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'Stagehand Browser Agent API',
    }));

    // Initialize Stagehand for API
    appLogger.info('Initializing Stagehand...');
    stagehand = new Stagehand({ ...StagehandConfig });
    await stagehand.init();
    appLogger.info('Stagehand initialized successfully');

    // Dependency Injection & Composition Root
  const browserAgent = new StagehandAgent(stagehand.page, observabilityClient, stagehand);
    const stagehandDemoUseCase = new RunStagehandDemoUseCase({
        browserAgent,
        logger: appLogger instanceof PinoLogger ? appLogger.child({ useCase: 'stagehand-demo' }) : appLogger
    });

    // JWT Authentication middleware
    const jwtAuthMiddleware = createJwtAuthMiddleware({
      logger: appLogger,
      skipPaths: ['/health', '/api-docs', '/', '/favicon.ico'],
    });

    // Setup routes với middleware riêng biệt
    app.use('/api/automation', 
      jwtAuthMiddleware,
      handleValidationErrors(appLogger),
      createAutomationRoutes(stagehandDemoUseCase)
    );
    
    app.use('/api/Auto3DLoading', 
      jwtAuthMiddleware,
      handleValidationErrors(appLogger),
      create3DLoadingRoutes(browserAgent)
    );

    app.use('/api/invoices', 
      //jwtAuthMiddleware,
      handleValidationErrors(appLogger),
      createInvoiceRoutes(stagehand)
    );

    app.use('/api/information', 
      jwtAuthMiddleware,
      handleValidationErrors(appLogger),
      createInformationRoutes(browserAgent)
    );

    app.use('/api/s3', 
      jwtAuthMiddleware,
      handleValidationErrors(appLogger),
      createS3Routes()
    );

    // Swagger API documentation
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'Stagehand Browser Agent API',
    }));

    // Health check endpoint tại root level
    app.get('/health', (req, res) => {
        res.json({
            success: true,
            message: 'Stagehand Browser Agent API is running',
            version: '1.0.0',
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId }),
        });
    });

    // Root endpoint
    app.get('/', (req, res) => {
        res.json({
            message: 'Stagehand Browser Agent API',
            version: '1.0.0',
            documentation: '/api-docs',
            endpoints: {
                health: 'GET /health',
                demo: 'POST /api/automation/demo',
                caimepInvoice: 'POST /api/invoices/caimep/download',
            },
            timestamp: new Date().toISOString(),
            ...(req.traceId && { traceId: req.traceId }),
        });
    });

    // Error handling middleware (must be last)
    app.use(createErrorTracingMiddleware(appLogger));
    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
}

async function startServer(): Promise<void> {
    try {
        const app = await createApp();
        const PORT = process.env.PORT || 3000;
        const HOST = process.env.HOST || 'localhost';

        const server = app.listen(PORT, () => {
            console.log(`
                🚀 Stagehand Browser Agent API Server Started!
                📍 Server: http://${HOST}:${PORT}
                📖 Docs: http://${HOST}:${PORT}/api-docs
                🩺 Health: http://${HOST}:${PORT}/health
                🔍 Observability: ${observabilityClient.isEnabled() ? '✅ Langfuse Enabled' : '❌ Langfuse Disabled'}
                🎉 Ready to receive requests!
            `);
        });

        // Graceful shutdown handling
        const gracefulShutdown = async (signal: string): Promise<void> => {
            console.log(`\n🛑 Shutting down (${signal})...`);

            server.close(async () => {
                console.log('📡 HTTP server closed');

                if (stagehand) {
                    await stagehand.close();
                    console.log('🔒 Stagehand closed');
                }

                // Flush observability data
                if (observabilityClient.isEnabled()) {
                    await observabilityClient.flush();
                    await observabilityClient.shutdown();
                    console.log('📊 Langfuse closed');
                }

                console.log('✅ Shutdown completed');
                process.exit(0);
            });
        };

        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    } catch (error) {
        console.error('❌ Failed to start server:', error);

        if (stagehand) {
            await stagehand.close();
        }

        // Cleanup observability
        if (observabilityClient.isEnabled()) {
            await observabilityClient.shutdown();
        }

        process.exit(1);
    }
}

// Start the server
startServer().catch((error) => {
    console.error('💥 Fatal startup error:', error);
    process.exit(1);
}); 