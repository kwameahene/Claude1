from abc import ABC, abstractmethod

from jobhunter.models import Job


class JobSource(ABC):
    name: str

    @abstractmethod
    def fetch(self, source_config: dict) -> list[Job]:
        """Return normalized Jobs for this source.

        Must not raise on partial failure - catch and log per-company/
        per-page errors internally so one bad entry doesn't kill the run.
        """
