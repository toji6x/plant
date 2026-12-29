import sys, types
sys.modules['cgi'] = types.SimpleNamespace(parse_header=lambda x: (x, {}))

import os
import io
import base64
import json
import requests
from fastapi import FastAPI, File, UploadFile, Query
from fastapi.middleware.cors import CORSMiddleware
from googletrans import Translator
from gtts import gTTS

# 🔹 Gemini API Configuration
GEMINI_API_KEY = os.environ["GEMINI_API_KEY"]
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"

# Initialize FastAPI
app = FastAPI()

# Enable CORS for all origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

translator = Translator()

# 🧠 Helper: Send image + prompt to Gemini
def query_gemini(image_bytes: bytes, prompt: str) -> str:
    image_b64 = base64.b64encode(image_bytes).decode("utf-8")

    headers = {
        "Content-Type": "application/json",
        "X-goog-api-key": GEMINI_API_KEY,
    }

    data = {
        "contents": [
            {
                "parts": [
                    {"text": prompt},
                    {"inline_data": {"mime_type": "image/jpeg", "data": image_b64}},
                ]
            }
        ]
    }

    response = requests.post(GEMINI_URL, headers=headers, json=data, timeout=30)
    response.raise_for_status()
    result = response.json()
    return result["candidates"][0]["content"]["parts"][0]["text"].strip()


@app.post("/predict")
async def predict(file: UploadFile = File(...), lang: str = Query(default="en")):
    image_bytes = await file.read()

    # 1️⃣ Check if it's a leaf
    check_prompt = (
        "You are an image classifier. Look at the image carefully and respond ONLY 'yes' or 'no'. "
        "Respond 'yes' if it shows a plant leaf (healthy or diseased, any shape or color). "
        "Respond 'no' if it clearly does not contain a leaf."
    )

    try:
        leaf_check = query_gemini(image_bytes, check_prompt).lower()
    except Exception as e:
        print("Leaf check failed:", e)
        leaf_check = "yes"  # fallback

    if "no" in leaf_check:
        msg = "This image does not appear to contain a leaf. Please upload a clear plant leaf photo."
        if lang != "en":
            msg = translator.translate(msg, dest=lang).text
        return {"prediction": "Not a leaf", "solution": msg, "confidence": 0.0, "lang": lang}

    # 2️⃣ Ask Gemini to identify disease + suggest solution (in English for consistency)
    prompt = (
        "You are an expert plant pathologist. Look carefully at this leaf image and identify the plant species "
        "and any visible disease, pest attack, or nutrient deficiency. "
        "If the leaf looks normal, say 'Healthy leaf'. "
        "Always refer to the image as a 'leaf' (not fruit, plant, or crop) in all languages. "
        "Then, briefly explain the cause and provide a practical, relevant solution for farmers, "
        "including prevention or treatment steps using eco-friendly or commonly available methods. "
        "Respond in English using this exact format:\n\n"
        "Prediction: <disease name>\nSolution: <recommended solution>"
    )

    try:
        gemini_response = query_gemini(image_bytes, prompt)
    except Exception as e:
        print("Gemini error:", e)
        return {"error": "Gemini API failed. Please try again later."}

    # 3️⃣ Parse Gemini response
    prediction, solution = "Unknown", "No solution provided."
    for line in gemini_response.split("\n"):
        if line.lower().startswith("prediction:"):
            prediction = line.split(":", 1)[1].strip()
        elif line.lower().startswith("solution:"):
            solution = line.split(":", 1)[1].strip()

    # 4️⃣ Translate both if not English
    if lang != "en":
        try:
            prediction_translated = translator.translate(prediction, dest=lang).text
            solution_translated = translator.translate(solution, dest=lang).text
        except Exception as e:
            print("Translation error:", e)
            prediction_translated, solution_translated = prediction, solution
    else:
        prediction_translated, solution_translated = prediction, solution

    return {
        "prediction": prediction_translated,
        "solution": solution_translated,
        "confidence": 0.95,
        "lang": lang,
    }


# 🔊 Text-to-speech endpoint
@app.post("/speak")
async def speak(text: str = Query(...), lang: str = Query(default="en")):
    try:
        clean_text = text.replace("_", " ").strip()
        tts = gTTS(text=clean_text, lang=lang)
        audio_path = "speech.mp3"
        tts.save(audio_path)

        with open(audio_path, "rb") as f:
            audio_base64 = base64.b64encode(f.read()).decode("utf-8")

        return {"audio": audio_base64, "lang": lang, "clean_text": clean_text}
    except Exception as e:
        return {"error": str(e)}
