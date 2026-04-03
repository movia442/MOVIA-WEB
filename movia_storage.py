import json
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path
from typing import Dict, List


DATA_FILE = Path("progress.json")


@dataclass
class SessionRecord:
    datetime: str
    exercise: str
    repetitions: int


class ProgressStorage:
    """
    Manejo simple de progreso en un archivo JSON local.
    """

    def __init__(self, path: Path = DATA_FILE):
        self.path = path
        self._ensure_file()

    def _ensure_file(self):
        if not self.path.exists():
            self._write_data({"sessions": []})

    def _read_data(self) -> Dict:
        if not self.path.exists():
            return {"sessions": []}
        with self.path.open("r", encoding="utf-8") as f:
            return json.load(f)

    def _write_data(self, data: Dict):
        with self.path.open("w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

    def add_session(self, exercise: str, repetitions: int):
        data = self._read_data()
        sessions: List[Dict] = data.get("sessions", [])
        rec = SessionRecord(
            datetime=datetime.now().isoformat(timespec="seconds"),
            exercise=exercise,
            repetitions=repetitions,
        )
        sessions.append(asdict(rec))
        data["sessions"] = sessions
        self._write_data(data)

    def get_stats(self) -> Dict[str, int]:
        """
        Devuelve repeticiones totales por ejercicio.
        """
        data = self._read_data()
        totals: Dict[str, int] = {}
        for s in data.get("sessions", []):
            ex = s.get("exercise", "desconocido")
            reps = int(s.get("repetitions", 0))
            totals[ex] = totals.get(ex, 0) + reps
        return totals

