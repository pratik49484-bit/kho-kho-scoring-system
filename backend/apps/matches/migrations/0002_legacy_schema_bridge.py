from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("matches", "0001_initial"),
    ]

    operations = [
        migrations.RunSQL(
            sql="""
            ALTER TABLE matches_match
            ADD COLUMN IF NOT EXISTS team_a varchar(200) NOT NULL DEFAULT '';
            """,
            reverse_sql="""
            ALTER TABLE matches_match
            DROP COLUMN IF EXISTS team_a;
            """,
        ),
        migrations.RunSQL(
            sql="""
            ALTER TABLE matches_match
            ADD COLUMN IF NOT EXISTS team_b varchar(200) NOT NULL DEFAULT '';
            """,
            reverse_sql="""
            ALTER TABLE matches_match
            DROP COLUMN IF EXISTS team_b;
            """,
        ),
        migrations.RunSQL(
            sql="""
            ALTER TABLE matches_matchresult
            ADD COLUMN IF NOT EXISTS winner integer NOT NULL DEFAULT 0;
            """,
            reverse_sql="""
            ALTER TABLE matches_matchresult
            DROP COLUMN IF EXISTS winner;
            """,
        ),
    ]

