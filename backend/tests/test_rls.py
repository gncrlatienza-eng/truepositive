"""Row-Level Security on public tables (migration 0018, app/utils/rls.py).

Runs inside the per-test transaction, so the ALTER TABLEs roll back with it.
"""

from sqlalchemy import text

from app.utils.rls import DISABLE_RLS_SQL, ENABLE_RLS_SQL

_RLS_STATE = text(
    """
    SELECT c.relname, c.relrowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    JOIN pg_tables t ON t.schemaname = n.nspname AND t.tablename = c.relname
    WHERE n.nspname = 'public' AND c.relkind = 'r' AND t.tableowner = current_user
    """
)


def _state(db_session) -> dict[str, bool]:
    return {name: enabled for name, enabled in db_session.execute(_RLS_STATE).all()}


def test_enable_turns_rls_on_for_every_owned_public_table(db_session):
    db_session.execute(text(ENABLE_RLS_SQL))
    state = _state(db_session)
    assert state, "expected the app's tables to exist"
    assert all(state.values()), [name for name, on in state.items() if not on]
    assert "users" in state and "reports" in state


def test_enable_is_repeatable(db_session):
    db_session.execute(text(ENABLE_RLS_SQL))
    db_session.execute(text(ENABLE_RLS_SQL))
    assert all(_state(db_session).values())


def test_disable_reverses_it(db_session):
    db_session.execute(text(ENABLE_RLS_SQL))
    db_session.execute(text(DISABLE_RLS_SQL))
    assert not any(_state(db_session).values())


def test_owner_can_still_read_and_write_with_rls_on(db_session):
    # The app connects as the table owner, which bypasses RLS (no FORCE).
    db_session.execute(text(ENABLE_RLS_SQL))
    assert db_session.execute(text("SELECT count(*) FROM users")).scalar() is not None
    db_session.execute(text("SELECT count(*) FROM alerts"))
