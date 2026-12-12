import os
import sqlite3


class HybridRow(dict):
    """Support both row['column'] and row[0]."""

    def __init__(self, names, values):
        super().__init__(zip(names, values))
        self._values = tuple(values)

    def __getitem__(self, key):
        if isinstance(key, int):
            return self._values[key]
        return super().__getitem__(key)


def hybrid_row_factory(cursor):
    description = cursor.description

    if description is None:
        return None

    names = [column.name for column in description]

    def make_row(values):
        return HybridRow(names, values)

    return make_row


class DatabaseConnection:
    """Small compatibility layer for SQLite and PostgreSQL."""

    def __init__(self, connection, dialect):
        self.connection = connection
        self.dialect = dialect

    def execute(self, sql, params=()):
        if self.dialect == "postgres":
            sql = sql.replace("?", "%s")

        return self.connection.execute(sql, params)

    def insert_id(self, sql, params=()):
        if self.dialect == "postgres":
            if "RETURNING" not in sql.upper():
                sql = sql.rstrip().rstrip(";") + " RETURNING id"
            row = self.execute(sql, params).fetchone()
            return row[0]

        cursor = self.execute(sql, params)
        return cursor.lastrowid

    def executescript(self, script):
        if self.dialect == "sqlite":
            return self.connection.executescript(script)

        cursor = self.connection.cursor()
        for statement in script.split(";"):
            statement = statement.strip()
            if statement:
                cursor.execute(statement)
        return cursor

    def commit(self):
        self.connection.commit()

    def close(self):
        self.connection.close()


def connect_database(sqlite_path):
    database_url = os.getenv("DATABASE_URL", "").strip()

    if database_url:
        try:
            import psycopg
        except ImportError as exc:
            raise RuntimeError(
                "DATABASE_URL is set but psycopg is not installed."
            ) from exc

        connection = psycopg.connect(
            database_url,
            row_factory=hybrid_row_factory,
        )
        return DatabaseConnection(connection, "postgres")

    connection = sqlite3.connect(sqlite_path)
    connection.row_factory = sqlite3.Row
    return DatabaseConnection(connection, "sqlite")
