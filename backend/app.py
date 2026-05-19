"""
app.py
======
Flask Backend - Sistem Rekomendasi Belajar Mahasiswa
Metode: K-Means Clustering
"""

import os
import json
import pickle
import numpy as np
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

# ── Inisialisasi Flask ──────────────────────────────────────────
BASE_DIR     = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.join(BASE_DIR, '..', 'frontend')
MODEL_PATH   = os.path.join(BASE_DIR, 'model.pkl')

app = Flask(__name__, static_folder=FRONTEND_DIR)
CORS(app)

# ── Load Model ──────────────────────────────────────────────────
def load_model():
    if not os.path.exists(MODEL_PATH):
        raise FileNotFoundError(
            f"Model tidak ditemukan di: {MODEL_PATH}\n"
            "Jalankan: python train_model.py"
        )
    with open(MODEL_PATH, 'rb') as f:
        return pickle.load(f)

try:
    model_bundle = load_model()
    kmeans      = model_bundle['kmeans']
    scaler      = model_bundle['scaler']
    FEATURES    = model_bundle['features']
    CLUSTER_MAP = model_bundle['cluster_map']
    METRICS     = model_bundle['metrics']
    print("✅ Model berhasil dimuat")
    print(f"   Silhouette Score: {METRICS['silhouette_score']}")
except Exception as e:
    print(f"❌ Gagal memuat model: {e}")
    model_bundle = None

# ── Validasi Input ──────────────────────────────────────────────
def validate_input(data: dict) -> tuple[dict | None, str | None]:
    """Validasi setiap nilai mata kuliah (0-100)."""
    if not FEATURES:
        return None, "Model belum dimuat"

    nilai = {}
    for fitur in FEATURES:
        raw = data.get(fitur)
        if raw is None:
            return None, f"Field '{fitur}' tidak ditemukan dalam request"
        try:
            v = float(raw)
        except (ValueError, TypeError):
            return None, f"Nilai '{fitur}' harus berupa angka"
        if not (0 <= v <= 100):
            return None, f"Nilai '{fitur}' harus antara 0 dan 100, diterima: {v}"
        nilai[fitur] = v

    return nilai, None

# ── Endpoint: Serve Frontend ────────────────────────────────────
@app.route('/')
def index():
    return send_from_directory(FRONTEND_DIR, 'index.html')

@app.route('/<path:filename>')
def static_files(filename):
    return send_from_directory(FRONTEND_DIR, filename)

# ── Endpoint: Health Check ──────────────────────────────────────
@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        "status" : "ok",
        "model"  : "loaded" if model_bundle else "not loaded",
        "metrics": METRICS if model_bundle else {}
    })

# ── Endpoint: Info Model ────────────────────────────────────────
@app.route('/model-info', methods=['GET'])
def model_info():
    if not model_bundle:
        return jsonify({"error": "Model belum dimuat"}), 503
    return jsonify({
        "n_clusters"      : model_bundle['n_clusters'],
        "features"        : FEATURES,
        "metrics"         : METRICS,
        "cluster_mapping" : CLUSTER_MAP
    })

# ── Endpoint: Prediksi ──────────────────────────────────────────
@app.route('/predict', methods=['POST'])
def predict():
    # Pastikan model sudah dimuat
    if not model_bundle:
        return jsonify({
            "success": False,
            "error"  : "Model belum dimuat. Jalankan train_model.py terlebih dahulu."
        }), 503

    # Ambil JSON body
    if not request.is_json:
        return jsonify({
            "success": False,
            "error"  : "Content-Type harus application/json"
        }), 400

    data = request.get_json(force=True)

    # Validasi input
    nilai, err = validate_input(data)
    if err:
        return jsonify({"success": False, "error": err}), 422

    # Prediksi cluster
    X_input   = np.array([[nilai[f] for f in FEATURES]])
    X_scaled  = scaler.transform(X_input)
    cluster_id = int(kmeans.predict(X_scaled)[0])

    # Ambil info cluster
    info = CLUSTER_MAP[cluster_id]

    # Hitung rata-rata input mahasiswa
    avg_nilai = round(float(np.mean(list(nilai.values()))), 2)

    # Identifikasi mata kuliah terkuat & terlemah
    sorted_mk = sorted(nilai.items(), key=lambda x: x[1])
    terlemah  = sorted_mk[:2]
    terkuat   = sorted_mk[-2:]

    return jsonify({
        "success"     : True,
        "cluster"     : cluster_id,
        "kategori"    : info["kategori"],
        "emoji"       : info["emoji"],
        "rekomendasi" : info["rekomendasi"],
        "rata_rata"   : avg_nilai,
        "nilai_input" : nilai,
        "analisis"    : {
            "terlemah": [{"matkul": k.replace("_", " "), "nilai": v} for k, v in terlemah],
            "terkuat" : [{"matkul": k.replace("_", " "), "nilai": v} for k, v in terkuat]
        },
        "cluster_info": {
            "rata_rata_cluster": info["rata_rata"]
        }
    })

# ── Main ────────────────────────────────────────────────────────
if __name__ == '__main__':
    print("\n" + "=" * 55)
    print("  SISTEM REKOMENDASI BELAJAR MAHASISWA")
    print("  Backend Flask • K-Means Clustering")
    print("=" * 55)
    print(f"  Buka browser: http://localhost:5000")
    print(f"  API predict : POST http://localhost:5000/predict")
    print("=" * 55 + "\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
