from __future__ import annotations

from datetime import datetime, timezone
from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class ScenarioRunRecord(Base):
    """Persisted climate scenario run metadata and serialized scientific outputs."""

    __tablename__ = "scenario_runs"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="pending")
    baseline_pathway: Mapped[str] = mapped_column(String(32), nullable=False, default="ssp245")
    start_year: Mapped[int] = mapped_column(Integer, nullable=False, default=2025)
    target_year: Mapped[int] = mapped_column(Integer, nullable=False, default=2050)
    end_year: Mapped[int] = mapped_column(Integer, nullable=False, default=2100)

    co2_reduction_pct: Mapped[float] = mapped_column(Float, nullable=False, default=50.0)
    ch4_reduction_pct: Mapped[float] = mapped_column(Float, nullable=False, default=50.0)
    n2o_reduction_pct: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    forest_restoration_pct: Mapped[float] = mapped_column(Float, nullable=False, default=50.0)
    deforestation_reduction_pct: Mapped[float] = mapped_column(Float, nullable=False, default=50.0)
    renewable_transition_pct: Mapped[float] = mapped_column(Float, nullable=False, default=50.0)

    parameters_json: Mapped[str] = mapped_column(Text, nullable=False)
    results_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SavedDiscoveryRecord(Base):
    """User-saved planetary discoveries, viewpoints, and comparative snapshots."""

    __tablename__ = "saved_discoveries"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    mode: Mapped[str] = mapped_column(String(32), nullable=False)
    notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    state_json: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
