import pytest

from jobhunter.config import load_config


def test_load_real_config():
    config = load_config("config/criteria.yaml", env_path="tests/fixtures/empty.env")
    assert "titles" in config.criteria
    assert config.resume_path.endswith("resume/resume.docx")
    assert config.llm["model"] == "claude-sonnet-5"


def test_missing_config_raises():
    with pytest.raises(FileNotFoundError):
        load_config("config/does-not-exist.yaml")


def test_missing_required_section_raises(tmp_path):
    bad_config = tmp_path / "bad.yaml"
    bad_config.write_text("profile:\n  resume_path: x\n")
    with pytest.raises(ValueError):
        load_config(str(bad_config))
