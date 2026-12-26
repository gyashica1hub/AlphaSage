"""Small SQLite foundation used by local development and tests."""

import sqlite3
from pathlib import Path
from typing import Iterator

from src.config import settings


def _database_path() -> Path:
    prefix = "sqlite:///"
    if not settings.database_url.startswith(prefix):
        raise ValueError("Local foundation currently supports sqlite:/// URLs only")
    return Path(settings.database_url[len(prefix):])


def get_connection() -> sqlite3.Connection:
    path = _database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_database() -> None:
    schema_path = Path(__file__).with_name("schema.sql")
    with get_connection() as connection:
        connection.executescript(schema_path.read_text(encoding="utf-8"))
        columns = {row[1] for row in connection.execute("PRAGMA table_info(users)").fetchall()}
        if "email_verified" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0")
            connection.execute("UPDATE users SET email_verified = 1")
        if "last_active_at" not in columns:
            connection.execute("ALTER TABLE users ADD COLUMN last_active_at TEXT")
        alert_columns = {row[1] for row in connection.execute("PRAGMA table_info(alerts)").fetchall()}
        if "cooldown_minutes" not in alert_columns:
            connection.execute("ALTER TABLE alerts ADD COLUMN cooldown_minutes INTEGER NOT NULL DEFAULT 60")
        if "last_triggered_at" not in alert_columns:
            connection.execute("ALTER TABLE alerts ADD COLUMN last_triggered_at TEXT")
        # Privacy-by-design migration: strip any legacy sender-identity columns from feedback_entries.
        feedback_columns = {row[1] for row in connection.execute("PRAGMA table_info(feedback_entries)").fetchall()}
        if feedback_columns and ({"user_id", "contact_email"} & feedback_columns or "status" not in feedback_columns):
            connection.execute(
                """CREATE TABLE feedback_entries_anon (
                    id TEXT PRIMARY KEY,
                    category TEXT NOT NULL CHECK (category IN ('bug', 'ux', 'feature', 'other')),
                    message TEXT NOT NULL,
                    page TEXT,
                    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'done')),
                    created_at TEXT NOT NULL
                )"""
            )
            status_expr = "status" if "status" in feedback_columns else "'new'"
            connection.execute(
                f"""INSERT INTO feedback_entries_anon (id, category, message, page, status, created_at)
                    SELECT id, category, message, page, {status_expr}, created_at FROM feedback_entries"""
            )
            connection.execute("DROP TABLE feedback_entries")
            connection.execute("ALTER TABLE feedback_entries_anon RENAME TO feedback_entries")


def connection() -> Iterator[sqlite3.Connection]:
    database = get_connection()
    try:
        yield database
    finally:
        database.close()
