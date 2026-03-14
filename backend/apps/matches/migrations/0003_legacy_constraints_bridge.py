from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("matches", "0002_legacy_schema_bridge"),
    ]

    operations = [
        migrations.RunSQL(
            sql="""
            ALTER TABLE matches_match ALTER COLUMN match_number DROP NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN match_date DROP NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN team_a_id DROP NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN team_b_id DROP NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN tournament_id DROP NOT NULL;
            """,
            reverse_sql="""
            ALTER TABLE matches_match ALTER COLUMN match_number SET NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN match_date SET NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN team_a_id SET NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN team_b_id SET NOT NULL;
            ALTER TABLE matches_match ALTER COLUMN tournament_id SET NOT NULL;
            """,
        ),
        migrations.RunSQL(
            sql="""
            ALTER TABLE matches_matchresult
            ALTER COLUMN is_draw SET DEFAULT false;
            """,
            reverse_sql="""
            ALTER TABLE matches_matchresult
            ALTER COLUMN is_draw DROP DEFAULT;
            """,
        ),
    ]

