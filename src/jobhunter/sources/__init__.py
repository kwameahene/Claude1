from jobhunter.sources.base import JobSource
from jobhunter.sources.greenhouse import GreenhouseSource
from jobhunter.sources.remotive import RemotiveSource
from jobhunter.sources.lever import LeverSource
from jobhunter.sources.ashby import AshbySource
from jobhunter.sources.remoteok import RemoteOKSource
from jobhunter.sources.adzuna import AdzunaSource
from jobhunter.sources.usajobs import USAJobsSource

SOURCE_REGISTRY: dict[str, JobSource] = {
    "greenhouse": GreenhouseSource(),
    "remotive": RemotiveSource(),
    "lever": LeverSource(),
    "ashby": AshbySource(),
    "remoteok": RemoteOKSource(),
    "adzuna": AdzunaSource(),
    "usajobs": USAJobsSource(),
}


def get_source(name: str) -> JobSource:
    try:
        return SOURCE_REGISTRY[name]
    except KeyError:
        raise ValueError(f"Unknown job source: {name}") from None
