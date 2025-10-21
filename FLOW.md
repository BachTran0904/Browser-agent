# 📚 FLOW CHI TIẾT - STAGEHAND BROWSER AGENT API

## 🏗️ KIẾN TRÚC TỔNG QUÁT

```
ENTRYPOINTS (API Server)   ← Node.js bắt đầu từ đây
    ↓
PRESENTATION (HTTP Layer)  ← Express controllers, routes  
    ↓
APPLICATION (Business)     ← Use cases, interfaces
    ↓  
INFRASTRUCTURE (Tools)     ← StagehandAgent wrapper
    ↓
EXTERNAL SERVICES         ← Stagehand, Browser, AI
```

## 🔄 FLOW API SERVER (`npm run start`)

### **Bước 1: Node.js khởi động API Server**
```bash
npm run start → tsx src/entrypoints/api/index.ts
```

### **Bước 2: Server setup và khởi tạo**
```typescript
// File: src/entrypoints/api/index.ts
async function startServer() {
  // 1. Tạo Express app + middleware
  const app = express();
  app.use(cors(), helmet(), express.json());
  
  // 2. Khởi tạo Stagehand (dùng StagehandConfig với AISdkClient)
  const stagehand = new Stagehand(StagehandConfig);
  await stagehand.init();
  
  // 3. Dependency injection (browserAgent + logger)
  const browserAgent = new StagehandAgent(stagehand.page);
  const logger = new PinoLogger();
  const useCase = new RunStagehandDemoUseCase({ browserAgent, logger });
  const controller = new AutomationController(useCase);
  
  // 4. Setup routes và lắng nghe
  app.use("/api/automation", createRoutes(controller));
  app.listen(3000);
}
```

### **Bước 3: HTTP Request processing**
```
User gửi: POST http://localhost:3000/api/automation/demo
    ↓
Express router nhận request
    ↓  
Route '/demo' được match
    ↓
Gọi controller.runDemo(req, res)
```

### **Bước 4: Use case thực thi**
```typescript
// File: src/application/use-cases/run-stagehand-demo.ts
async execute(): Promise<Result<output>> {
  // 1. Điều hướng browser
  await this.browserAgent.navigateTo("https://docs.stagehand.dev");
  
  // 2. Thực hiện các actions
  await this.browserAgent.act("Click the search box");
  
  // 3. Observe + Act
  const actions = await this.browserAgent.observe("Type query");
  await this.browserAgent.act(actions[0]);
  
  // 4. Extract data
  const data = await this.browserAgent.extract("get text", schema);
  
  return success({ extractedText: data.text });
}
```

### **Bước 5: Infrastructure layer**
```typescript  
// File: src/infrastructure/stagehand/stagehand-agent.ts
class StagehandAgent implements IBrowserAgent {
  async navigateTo(url: string) {
    await this.page.goto(url); // ← Gọi Stagehand API
  }
  
  async act(instruction: string) {
    await this.page.act(instruction); // ← Gọi Stagehand API
  }
  
  async observe(instruction: string) {
    const results = await this.page.observe(instruction);
    return results.map(r => ({...})); // ← Convert format
  }
}

// LLM client được cấu hình tại StagehandConfig sử dụng AISdkClient
import { AISdkClient } from "@/infrastructure/llm/aisdk-client";
import { bedrock } from "@ai-sdk/amazon-bedrock";

export const llmClient = new AISdkClient({
  model: bedrock("anthropic.claude-3-5-sonnet-20240620-v1:0"),
});
```

## 🎯 CONTROLLER XỬ LÝ REQUEST

### **Controller xử lý HTTP Request:**
```typescript
// File: src/presentation/controllers/automation-controller.ts
async runDemo(req: Request, res: Response) {
  try {
    const taskId = uuidv4(); // Tạo unique ID
    const startTime = Date.now();
    
    // Gọi CÙNG use case như CLI!
    const result = await this.stagehandDemoUseCase.execute();
    
    if (isSuccess(result)) {
      // Trả về JSON response thành công
      res.status(200).json({
        success: true,
        taskId,
        data: {
          extractedText: result.data.extractedText,
          executionTimeMs: Date.now() - startTime
        }
      });
    } else {
      // Trả về JSON response lỗi
      res.status(500).json({
        success: false,
        error: { message: result.error.message }
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: {...} });
  }
}
```

## 🔑 KHÁI NIỆM NODE.JS QUAN TRỌNG

### **1. async/await - Xử lý bất đồng bộ**
```typescript
const result = await stagehand.init(); 
```

### **2. Dependency Injection**
```typescript
class UseCase {
  constructor(private browser: IBrowserAgent) {} // Loose coupling
}

// Sử dụng:
const browser = new StagehandAgent(page);
const useCase = new UseCase(browser); // Inject!
```

### **3. Interface vs Implementation**
```typescript
// Interface = Hợp đồng
interface IBrowserAgent {
  navigateTo(url: string): Promise<void>;
}

// Implementation = Thực thi cụ thể
class StagehandAgent implements IBrowserAgent {
  async navigateTo(url: string) {
    await this.page.goto(url); // Gọi Stagehand thật
  }
}
```

### **4. Result Pattern - Không dùng Exception**
```typescript
// ✅ Result pattern:
async function doWork(): Promise<Result<string>> {
  if (error) return failure(new Error("Failed"));
  return success("Done!");
}

// Sử dụng:
const result = await doWork();
if (isSuccess(result)) {
  console.log(result.data); // Type safe!
} else {
  console.error(result.error);
}
```

## 📊 ĐẶC ĐIỂM API SERVER

| Aspect | Value |
|---|---|
| **Entry Point** | `api/index.ts` |
| **Input** | HTTP JSON requests |
| **Output** | HTTP JSON responses |
| **Use Cases** | ✅ Clean business logic |
| **Browser** | ✅ Persistent Stagehand instance |
| **Lifecycle** | Server runs forever, handles multiple requests |
| **Concurrent** | ✅ Multiple requests at same time |

## 🎯 TÓM TẮT FLOW

### **API Server:**
```
npm start → startServer() → new Stagehand() → init browser
→ setup Express → app.listen(3000) → [WAIT FOR REQUESTS]

User sends: POST /api/automation/demo
→ Express router → controller.runDemo() → useCase.execute() 
→ browser automation → return JSON response
```

## 🎯 CÁC API ENDPOINTS

### 1. Demo Automation
- **Endpoint**: `POST /api/automation/demo`
- **Mô tả**: Thực hiện automation demo với Stagehand
- **Body**: 
```json
{
  "url": "https://docs.stagehand.dev/reference/introduction", 
  "task": "Test basic automation"
}
```

### 2. Cai Mep Invoice Download
- **Endpoint**: `POST /api/caimep/download-invoice`
- **Mô tả**: Tự động tìm và tải hóa đơn PDF từ hệ thống Cai Mep
- **Body**:
```json
{
  "containerCode": "TRHU4249670",
  "taxCode": " ",
  "targetAmount": 840000
}
```
- **Response**:
```json
{
  "success": true,
  "taskId": "uuid-here",
  "result": {
    "success": true,
    "message": "Đã bắt đầu tải PDF cho container TRHU4249670",
    "downloadStarted": true,
    "invoiceFound": true,
    "containerCode": "TRHU4249670",
    "targetAmount": "840,000.00"
  }
}
```

### Test Scripts
```bash
# Test Cai Mep API
pwsh -ExecutionPolicy Bypass -File test-caimep-api.ps1
```

**🎉 REST API with Clean Architecture for browser automation!** 