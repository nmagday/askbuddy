"""Database connection (Modules sheet: database.py).

Importing config first makes sure backend/.env has been read
(config.py calls load_dotenv()).
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase

import config

if not config.DATABASE_URL:
    raise RuntimeError("DATABASE_URL is missing. Add it to backend/.env")


class Base(DeclarativeBase):
    """Parent class of all table classes (see models.py)."""


# create_engine does not connect yet. The first query opens the connection.
# pool_pre_ping checks a connection before using it, so a restarted database
# does not leave the app with dead connections.
engine = create_engine(config.DATABASE_URL, pool_pre_ping=True)
