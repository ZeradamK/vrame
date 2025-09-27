import logging
import os
import uuid
import tempfile
import requests

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def get_temp_path():
    temp_dir = os.path.join(os.path.dirname(__file__), "temp")
    os.makedirs(temp_dir, exist_ok=True)
    random_filename = f"temp_{str(uuid.uuid4())[:8]}"
    return os.path.join(temp_dir, random_filename)


def download_to_temp(url: str) -> str:
    """Download a URL to a temporary file path and return the local path."""
    resp = requests.get(url, stream=True, timeout=30)
    resp.raise_for_status()
    suffix = os.path.splitext(url.split("?")[0])[-1] or ".mp4"
    fd, path = tempfile.mkstemp(suffix=suffix)
    with os.fdopen(fd, "wb") as f:
        for chunk in resp.iter_content(chunk_size=8192):
            if chunk:
                f.write(chunk)
    return path


# Placeholder for future video processing functions
# For now, we'll keep the backend simple without OpenCV dependencies