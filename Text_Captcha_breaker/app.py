from fastapi import FastAPI, UploadFile, File
import os
from PIL import Image
import uvicorn
import OCR_captcha 

app = FastAPI()

@app.post("/get_pred")
def get_predict_text(captcha_image: UploadFile = File(...)):
    pred = OCR_captcha.get_text(Image.open(captcha_image.file))
    return pred

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 8080))
    uvicorn.run(app, host="0.0.0.0", port=port)
