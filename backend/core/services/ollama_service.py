import requests
import logging

logger = logging.getLogger(__name__)

class OllamaService:
    OLLAMA_URL = "http://localhost:11434"
    PREFERRED_MODEL = "llama31-local:latest"

    @classmethod
    def get_available_model(cls) -> str:
        try:
            res = requests.get(f"{cls.OLLAMA_URL}/api/tags", timeout=3.0)
            if res.status_code == 200:
                data = res.json()
                models = data.get("models", [])
                if models:
                    model_names = [m.get("name") for m in models if m.get("name")]
                    # Check for preferred model first
                    if cls.PREFERRED_MODEL in model_names:
                        return cls.PREFERRED_MODEL
                    # Fallback chain
                    for preferred in ["llama31-local", "llama3", "llama2", "phi3", "mistral", "gemma"]:
                        for name in model_names:
                            if preferred in name.lower():
                                return name
                    return model_names[0]
        except Exception as e:
            logger.warning(f"Failed to query Ollama tags API: {e}")
        return cls.PREFERRED_MODEL

    @classmethod
    def generate_text(cls, prompt: str) -> str:
        model = cls.get_available_model()
        logger.info(f"Ollama generating with model: {model}")
        payload = {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "format": "json"
        }
        try:
            res = requests.post(f"{cls.OLLAMA_URL}/api/generate", json=payload, timeout=60.0)
            if res.status_code == 200:
                data = res.json()
                return data.get("response", "")
            else:
                logger.error(f"Ollama returned status code {res.status_code}: {res.text}")
        except requests.exceptions.Timeout:
            logger.error("Ollama API request timed out after 60s")
        except Exception as e:
            logger.error(f"Error calling Ollama API: {e}")
        return ""

    @classmethod
    def is_available(cls) -> bool:
        """Check if Ollama is running and reachable."""
        try:
            res = requests.get(f"{cls.OLLAMA_URL}/api/tags", timeout=2.0)
            return res.status_code == 200
        except Exception:
            return False
