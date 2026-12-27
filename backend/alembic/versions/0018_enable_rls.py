"""Enable Row-Level Security on every public table.

Supabase's weekly advisor flagged `rls_disabled_in_public`: with RLS off, the
project's auto-generated Data API lets anyone with the project URL and anon
key read, edit and delete these tables. The backend does not use that API (it
connects directly as the table owner, which bypasses RLS), so enabling RLS
with no policies closes it without changing app behaviour. See
app/utils/rls.py for the SQL and the reasoning.

Revision ID: 0018
Revises: 0017
Create Date: 2026-12-28

"""

from typing import Sequence, Union

from alembic import op

from app.utils.rls import DISABLE_RLS_SQL, ENABLE_RLS_SQL

revision: str = "0018"
down_revision: Union[str, None] = "0017"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute(ENABLE_RLS_SQL)


def downgrade() -> None:
    op.execute(DISABLE_RLS_SQL)
