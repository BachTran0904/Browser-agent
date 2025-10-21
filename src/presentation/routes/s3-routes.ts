import { Router } from 'express';
import { S3Controller } from '../controllers/s3-controller';
import { S3Service } from '../../infrastructure/storage/s3-service';
import { SlackService } from '../../infrastructure/notifications/slack-service';

const router = Router();

// Factory function để tạo controller với dependencies
export function createS3Routes(): Router {
  const slackService = new SlackService();
  const s3Service = new S3Service(slackService);
  const controller = new S3Controller(s3Service);

  // POST /api/s3/presigned-url
  router.post('/presigned-url', controller.createPresignedUrl.bind(controller));

  // GET /api/s3/file-exists/:key
  router.get('/file-exists/:key', controller.checkFileExists.bind(controller));

  return router;
}