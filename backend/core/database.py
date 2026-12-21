import sqlite3
from pathlib import Path

DB_PATH = Path("data/biodiversity.db")

def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(DB_PATH) as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS observations (
                observation_id TEXT PRIMARY KEY,
                source_id TEXT,
                audio_path TEXT,
                image_path TEXT,
                timestamp TEXT,
                habitat TEXT,
                species_label TEXT,
                status TEXT,
                confidence REAL,
                cluster_id INTEGER,
                priority_score REAL,
                explanation TEXT
            )
        """)
        conn.commit()
    return str(DB_PATH)

if __name__ == "__main__":
    print("[DB] Initialized SQLite database ->", init_db())
