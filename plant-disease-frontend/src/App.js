import React, { useState, useRef } from 'react';
import axios from 'axios';
import './App.css';

// 🌍 Define backend URL here — easy to switch between environments
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || "http://127.0.0.1:8000";
// const BACKEND_URL = "https://usurpative-tequila-bisymmetrically.ngrok-free.dev"; // Ngrok URL

function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lang, setLang] = useState('en');
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setResult(null);
  };

  // 🎥 Start camera
  const startCamera = async () => {
    setResult(null);
    setCameraActive(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("Unable to access camera. Please allow permission.");
      console.error(err);
    }
  };

  // 📸 Capture photo from camera
  const capturePhoto = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      const capturedFile = new File([blob], "captured.jpg", { type: "image/jpeg" });
      setFile(capturedFile);
      setCameraActive(false);

      const stream = video.srcObject;
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    }, 'image/jpeg');
  };

  // 🚀 Upload for analysis
  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await axios.post(
        `${BACKEND_URL}/predict?lang=${encodeURIComponent(lang)}`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      setResult(res.data);
    } catch (err) {
      console.error(err);
      setResult({ error: 'Upload failed. Please ensure the backend is running.' });
    } finally {
      setLoading(false);
    }
  };

  // 🔊 Speak Result
  const handleSpeak = async (text) => {
    if (!text) return;
    try {
      const cleanText = text.replaceAll("_", " ");
      const res = await axios.post(
        `${BACKEND_URL}/speak?text=${encodeURIComponent(cleanText)}&lang=${encodeURIComponent(lang)}`
      );
      const audioData = res.data.audio;

      if (audioData) {
        const audio = new Audio(`data:audio/mp3;base64,${audioData}`);
        audio.play();
      } else {
        alert("Unable to generate voice output.");
      }
    } catch (err) {
      console.error(err);
      alert("Speech generation failed.");
    }
  };

  return (
    <div className="app-root">
      <div className="background-overlay" />

      <div className="main-card">
        <div className="header">
          <span className="icon leaf" aria-hidden>🌿</span>
          <h1>Plant Disease Predictor</h1>
        </div>

        <p className="subtitle">
          Upload or capture a leaf image to detect plant diseases and hear the solution in your preferred language.
        </p>

        <div className="upload-section">
          {/* 📁 Upload from file */}
          <label className="file-label">
            <span className="icon">📤</span>
            <span>{file ? file.name : 'Choose Leaf Image'}</span>
            <input type="file" accept="image/*" onChange={handleFileChange} hidden />
          </label>

          {/* 📷 Capture from camera */}
          <button className="camera-btn" onClick={startCamera}>
            <span className="icon">📷</span> Capture from Camera
          </button>

          {/* 🌐 Language selector */}
          <div className="lang-selector">
            <span className="icon">🌐</span>
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="en">English</option>
              <option value="ta">Tamil</option>
              <option value="hi">Hindi</option>
              <option value="te">Telugu</option>
              <option value="ml">Malayalam</option>
              <option value="ja">Japanese</option>
            </select>
          </div>

          {/* 🚀 Upload & Analyze */}
          <button className="upload-btn" onClick={handleUpload} disabled={!file || loading}>
              {loading ? (
              <>
                <span className="spin">⏳</span> Analyzing...
              </>
            ) : (
              'Upload & Analyze'
            )}
          </button>
        </div>

        {/* 🎥 Camera view */}
        {cameraActive && (
          <div className="camera-view">
            <video ref={videoRef} autoPlay playsInline width="100%" height="auto" />
            <canvas ref={canvasRef} width="400" height="300" hidden />
            <button className="capture-btn" onClick={capturePhoto}>
              Capture Photo
            </button>
          </div>
        )}

        {/* 🧾 Result section */}
        <div className="result-section">
          {result ? (
            result.error ? (
              <div className="error">{result.error}</div>
            ) : (
              <div className="result-card">
                <h2 className="pred">{result.prediction}</h2>
                <p className="confidence">
                  Confidence: {result.confidence ? (result.confidence * 100).toFixed(1) + '%' : 'N/A'}
                </p>
                <div className="solution">
                  <h3>Recommended Solution</h3>
                  <p>{result.solution}</p>
                </div>
                <div className="meta">Language: {result.lang || lang}</div>

                {/* 🔊 Speak Button */}
                <div className="voice-controls">
                  <button
                    className="speak-btn"
                    onClick={() => handleSpeak(result.prediction + ". " + result.solution)}
                  >
                    🔊 Speak Result
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="placeholder">
              🌱 Choose or capture an image and click <b>"Upload & Analyze"</b> to get results.
            </div>
          )}
        </div>

        <footer className="footer">
          <p>© 2026 Plant Disease Predictor •</p>
        </footer>
      </div>
    </div>
  );
}

export default App;