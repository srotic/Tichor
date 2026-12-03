"""Local, opt-in Demucs service. Install: python -m pip install demucs flask flask-cors
Run: python marble-vocal-server.py
Requires FFmpeg on PATH and a working PyTorch/torchaudio installation.
"""
import os, tempfile, subprocess, sys
from pathlib import Path
from flask import Flask, request, send_file, jsonify
from flask_cors import CORS
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 80 * 1024 * 1024
CORS(app, resources={r"/separate": {"origins": ["https://v3.tichor.com", "https://chat.tichor.com"]}})
@app.post("/separate")
def separate():
    if request.headers.get("Origin") not in ("https://v3.tichor.com", "https://chat.tichor.com"):
        return jsonify(error="Origin not allowed"), 403
    audio = request.files.get("audio")
    if not audio:
        return jsonify(error="Audio required"), 400
    import io
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / ("song" + (Path(audio.filename or "").suffix.lower() if Path(audio.filename or "").suffix.lower() in (".wav",".mp3",".m4a",".flac",".ogg",".aac") else ".wav"))
        audio.save(src)
        try:
            subprocess.run([sys.executable,"-m","demucs","-n","htdemucs","--two-stems","vocals","-d","cpu","-o",tmp,str(src)],check=True,timeout=1800,capture_output=True)
            result=Path(tmp)/"htdemucs"/"song"/"no_vocals.wav"
            return send_file(io.BytesIO(result.read_bytes()),mimetype="audio/wav",download_name="instrumental.wav")
        except (subprocess.SubprocessError,OSError):
            return jsonify(error="Demucs failed. Check local terminal, dependencies and model download."), 500
if __name__ == "__main__":
    app.run(host="127.0.0.1",port=8765,debug=False)
