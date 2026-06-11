import uvicorn
from fastapi import FastAPI, UploadFile, File, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Dict, List, Any
import numpy as np

# Import custom ML components
from models.spend_forecast import predict_category_spend
from models.ocr_processor import extract_invoice_data

app = FastAPI(title="VendorBridge AI Service", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SpendHistoryInput(BaseModel):
    history: Dict[str, List[float]]

@app.post("/api/ai/predict-spend")
async def predict_spend(data: SpendHistoryInput):
    """
    Predict next month spend for each category using a simple linear regression fit
    """
    predictions = {}
    for category, history_seq in data.history.items():
        forecast = predict_category_spend(history_seq)
        predictions[category] = {
            "historical": history_seq,
            "forecast": forecast
        }
    return {"predictions": predictions}

class AnomalyBid(BaseModel):
    price: float
    estimate: float

class AnomalyInput(BaseModel):
    bids: List[AnomalyBid]

@app.post("/api/ai/detect-anomalies")
async def detect_anomalies(data: AnomalyInput):
    """
    Detect price inflation anomalies comparing bid price to standard estimations.
    Returns anomaly flag and scoring indicator.
    """
    anomalies = []
    for bid in data.bids:
        # Standard anomaly calculation: check standard deviations
        deviation = 0
        if bid.estimate > 0:
            deviation = (bid.price - bid.estimate) / bid.estimate

        is_anomaly = False
        score = 0.0
        
        if deviation >= 0.5: # 50% deviation
            is_anomaly = True
            score = min(1.0, deviation - 0.4)
            
        anomalies.append({
            "is_anomaly": is_anomaly,
            "score": round(score, 2)
        })
    return {"anomalies": anomalies}

@app.post("/api/ai/ocr-invoice")
async def ocr_invoice(request: Request):
    """
    Process invoice file bytes and extract billing parameters.
    """
    file_bytes = await request.body()
    extracted = extract_invoice_data(file_bytes)
    return {"extracted": extracted}

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
