"""Persist Harbor's native lifecycle hooks for the Playground UI."""
import json
from pathlib import Path

from harbor.trial.hooks import TrialEvent


class PlaygroundEvents:
    async def on_job_start(self, job):
        self.path = Path(job.config.jobs_dir) / 'events.jsonl'
        for event in TrialEvent:
            job.add_hook(event, self.record)

    async def record(self, event):
        entry = {'event': event.event.value, 'timestamp': event.timestamp.isoformat(),
                 'trial_name': event.trial_name}
        with self.path.open('a') as stream:
            stream.write(json.dumps(entry) + '\n')
        print(f"[{entry['timestamp']}] {entry['event']}: {entry['trial_name']}", flush=True)

    async def on_job_end(self, job_result):
        pass
