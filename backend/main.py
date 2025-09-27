from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
import logging
import os
from helpers import get_temp_path, download_to_temp
from flask import send_file

app = Flask(__name__)

load_dotenv()


cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
cors = CORS(app, resources={r"/*": {"origins": cors_origins}})
log_level = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(level=getattr(logging, log_level, logging.INFO))
logger = logging.getLogger(__name__)

@app.route("/hello-world", methods=["GET"])
def hello_world():
    try:
        return jsonify({"Hello": "World"}), 200
    except Exception as e:
        logger.error(f"Error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/process", methods=["POST"])
def process_video():
    try:
        input_path = None
        if request.content_type and request.content_type.startswith("application/json"):
            data = request.get_json(silent=True) or {}
            url = data.get("url")
            if not url:
                return jsonify({"error": "url required"}), 400
            input_path = download_to_temp(url)
        else:
            if 'file' not in request.files:
                return jsonify({"error": "file required"}), 400
            f = request.files['file']
            tmp_base = get_temp_path()
            input_path = f"{tmp_base}.mp4"
            f.save(input_path)

        # For now, just return the input path as we're removing OpenCV processing
        return jsonify({"path": input_path, "message": "Video uploaded successfully"}), 200
    except Exception as e:
        logger.error(f"/process error: {e}")
        return jsonify({"error": str(e)}), 500


@app.route("/download", methods=["GET"])
def download():
    try:
        path = request.args.get("path")
        if not path or not os.path.isfile(path):
            return jsonify({"error": "invalid path"}), 400
        return send_file(path, as_attachment=True)
    except Exception as e:
        logger.error(f"/download error: {e}")
        return jsonify({"error": str(e)}), 500




if __name__ == "__main__":
    port = int(os.getenv("PORT", "8080"))
    debug = os.getenv("FLASK_DEBUG", "true").lower() == "true"
    app.run(host='0.0.0.0', port=port, debug=debug, use_reloader=False)


