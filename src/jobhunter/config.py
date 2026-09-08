from dataclasses import dataclass
from pathlib import Path

import yaml
from dotenv import load_dotenv

REQUIRED_TOP_LEVEL_KEYS = ["profile", "criteria", "sources", "digest", "llm"]


@dataclass
class Config:
    raw: dict
    config_dir: Path

    @property
    def resume_path(self) -> str:
        path = self.raw["profile"]["resume_path"]
        if Path(path).is_absolute():
            return path
        return str(self.config_dir / path)

    @property
    def criteria(self) -> dict:
        return self.raw["criteria"]

    @property
    def sources(self) -> dict:
        return self.raw["sources"]

    @property
    def digest(self) -> dict:
        return self.raw["digest"]

    @property
    def llm(self) -> dict:
        return self.raw["llm"]


def load_config(config_path: str, env_path: str | None = None) -> Config:
    load_dotenv(dotenv_path=env_path or ".env")

    path = Path(config_path)
    if not path.exists():
        raise FileNotFoundError(f"Config file not found: {config_path}")

    raw = yaml.safe_load(path.read_text(encoding="utf-8"))
    missing = [key for key in REQUIRED_TOP_LEVEL_KEYS if key not in raw]
    if missing:
        raise ValueError(f"Config is missing required section(s): {', '.join(missing)}")

    # config_dir is the repo root (config_path's parent's parent, since
    # criteria.yaml lives in config/ and resume_path is relative to repo root)
    config_dir = path.parent.parent
    return Config(raw=raw, config_dir=config_dir)
