from pathlib import Path

import pytest

from jobhunter.profile.resume_parser import extract_text

FIXTURES = Path(__file__).parent / "fixtures"


def test_extract_text_from_txt():
    text = extract_text(str(FIXTURES / "sample_resume.txt"))
    assert "Business Solutions Architect" in text


def test_unsupported_extension_raises(tmp_path):
    bad_file = tmp_path / "resume.xyz"
    bad_file.write_text("hello")
    with pytest.raises(ValueError):
        extract_text(str(bad_file))
