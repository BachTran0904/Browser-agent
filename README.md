# 🚀 Stagehand Browser Agent

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)

Một hệ thống tự động hóa trình duyệt thông minh được xây dựng với **Stagehand** và **Clean Architecture**, sử dụng **AWS Bedrock** cho AI processing.

## 🏗️ Architecture

Dự án tuân theo nguyên tắc **Clean Architecture** với các layer rõ ràng:

```
src/
├── domain/              # Business logic thuần túy
│   ├── entities/        # Domain entities
│   └── value-objects/   # Value objects
├── application/         # Use cases và interfaces
│   ├── interfaces/      # Contracts (IBrowserAgent, ILogger)
│   ├── use-cases/       # Business operations
│   └── dtos/           # Data transfer objects
├── infrastructure/     # External dependencies
│   ├── stagehand/      # Stagehand automation adapter
│   ├── llm/           # AWS Bedrock LLM client
│   └── logger/        # Logging implementation
├── presentation/       # Controllers, routes, middleware
│   ├── controllers/    # API controllers
│   ├── routes/        # Express routes
│   └── middleware/    # Express middleware
├── entrypoints/       # Application entry points
└── shared/           # Shared utilities
    ├── types/        # Common types (Result pattern)
    ├── errors/       # Domain errors
    └── utils/        # Helper functions
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** ≥ 18
- **pnpm** (recommended) hoặc npm
- **AWS Account** với Bedrock access
- **TypeScript** knowledge

### Installation

```bash
# Clone repository
git clone <your-repo-url>
cd smartlog-browser-agent

# Install dependencies
pnpm install

# Setup environment
cp env.example .env
# Edit .env với AWS credentials của bạn

# Install browsers
npx playwright install

# Build project
pnpm build

# Start development server
pnpm dev
```

### Environment Configuration

Sao chép `env.example` thành `.env` và cấu hình:

```bash
# AWS Bedrock (Required)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# Optional: Browserbase for cloud browsers
BROWSERBASE_API_KEY=your_api_key
BROWSERBASE_PROJECT_ID=your_project_id

# Optional: Google API Key (nếu dùng Google LLM hoặc dịch vụ Google)
GOOGLE_GENERATIVE_AI_API_KEY=your_GOOGLE_GENERATIVE_AI_API_KEY

# Server
PORT=3000
NODE_ENV=development
LOG_LEVEL=info
```

## 📖 API Documentation

### Start Server

```bash
pnpm start  # Production
pnpm dev    # Development with hot reload
```

Server sẽ chạy tại: `http://localhost:3000`

### API Endpoints

- **GET** `/` - API info và health check
- **GET** `/api-docs` - Swagger documentation
- **GET** `/api/automation/health` - Health check
- **POST** `/api/automation/demo` - Demo Stagehand automation
- **POST** `/api/caimep/download-invoice` - Download CaiMep invoice

### Example: Demo Automation

```bash
curl -X POST http://localhost:3000/api/automation/demo \
  -H "Content-Type: application/json" \
  -d '{
    "searchQuery": "What is Stagehand?",
    "targetUrl": "https://docs.stagehand.dev"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "extractedText": "Stagehand is an SDK for automating browsers...",
    "searchQuery": "What is Stagehand?",
    "targetUrl": "https://docs.stagehand.dev"
  }
}
```

## 🧩 Key Features

### Type-Safe Error Handling
```typescript
import { Result, success, failure } from '@/shared/types/result';

async function someOperation(): Promise<Result<Data, Error>> {
  try {
    const data = await riskyOperation();
    return success(data);
  } catch (error) {
    return failure(new BrowserAutomationError("Operation failed", error));
  }
}
```

### Dependency Injection
```typescript
// Use case with injected dependencies
const useCase = new RunStagehandDemoUseCase({
  browserAgent: new StagehandAgent(page),
  logger: new PinoLogger()
});
```

### Structured Logging
```typescript
logger.info('Operation started', {
  operation: 'automation',
  targetUrl: 'https://example.com',
  timestamp: Date.now()
});
```

## 🛠️ Development

### Scripts

```bash
pnpm build          # Build production
pnpm dev           # Development với hot reload  
pnpm test          # Run tests
pnpm test:watch    # Watch mode
pnpm test:coverage # Coverage report
pnpm lint          # ESLint
pnpm lint:fix      # Fix linting issues
pnpm type-check    # TypeScript type checking
```

### Testing

```bash
# Run all tests
pnpm test

# Run với coverage
pnpm test:coverage

# Watch mode
pnpm test:watch
```

### Code Quality

Project sử dụng:
- **ESLint** với TypeScript rules
- **Prettier** cho code formatting
- **Strict TypeScript** configuration
- **Jest** cho testing
- **Pino** cho structured logging

## 🏛️ Architecture Principles

### Clean Architecture
- **Dependency Inversion**: Infrastructure phụ thuộc vào Application
- **Single Responsibility**: Mỗi class có một trách nhiệm
- **Interface Segregation**: Interfaces nhỏ và focused
- **Testability**: Dễ dàng mock và test

### Error Handling
- **Result Pattern**: Thay vì throw exceptions
- **Domain Errors**: Specific error types cho business logic
- **Structured Logging**: Log with context và metadata

### Browser Automation
- **Stagehand Integration**: Wrapper around Playwright
- **AI-Powered Actions**: Intelligent element selection
- **Error Recovery**: Graceful handling của automation failures

## 🔧 Configuration

### Stagehand Config
```typescript
import { AISdkClient } from "@/infrastructure/llm/aisdk-client";
import { bedrock } from "@ai-sdk/amazon-bedrock";

const StagehandConfig: ConstructorParams = {
  verbose: 1,
  env: "LOCAL",
  llmClient: new AISdkClient({
    model: bedrock("anthropic.claude-3-5-sonnet-20240620-v1:0")
  })
};
```

### Using Gemini instead of Bedrock
```typescript
import { google } from "@ai-sdk/google";

const stagehand = new Stagehand({
  ...StagehandConfig,
  llmClient: new AISdkClient({
    model: google("models/gemini-1.5-flash")
  }),
});
```

### Docker
Để build container production:
```bash
docker build -t smartlog-agent .
docker run --env-file .env -p 3000:3000 smartlog-agent
```

## 📚 Learn More

- [Stagehand Documentation](https://docs.stagehand.dev)
- [Clean Architecture Guide](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)
- [AWS Bedrock](https://aws.amazon.com/bedrock/)
- [TypeScript Best Practices](https://www.typescriptlang.org/docs/)

## 🤝 Contributing

1. Fork repository
2. Tạo feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push branch: `git push origin feature/amazing-feature`
5. Tạo Pull Request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

**Built with ❤️ using Stagehand và Clean Architecture**
