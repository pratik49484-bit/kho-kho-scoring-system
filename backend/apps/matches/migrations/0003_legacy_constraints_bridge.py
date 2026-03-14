from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("matches", "0002_legacy_schema_bridge"),
    ]

    operations = [
        migrations.RunSQL(
            sql="""
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'match_number'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN match_number DROP NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'match_date'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN match_date DROP NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'team_a_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN team_a_id DROP NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'team_b_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN team_b_id DROP NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'tournament_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN tournament_id DROP NOT NULL';
              END IF;
            END $$;
            """,
            reverse_sql="""
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'match_number'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN match_number SET NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'match_date'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN match_date SET NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'team_a_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN team_a_id SET NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'team_b_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN team_b_id SET NOT NULL';
              END IF;

              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_match'
                  AND column_name = 'tournament_id'
              ) THEN
                EXECUTE 'ALTER TABLE matches_match ALTER COLUMN tournament_id SET NOT NULL';
              END IF;
            END $$;
            """,
        ),
        migrations.RunSQL(
            sql="""
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_matchresult'
                  AND column_name = 'is_draw'
              ) THEN
                EXECUTE 'ALTER TABLE matches_matchresult ALTER COLUMN is_draw SET DEFAULT false';
              END IF;
            END $$;
            """,
            reverse_sql="""
            DO $$
            BEGIN
              IF EXISTS (
                SELECT 1
                FROM information_schema.columns
                WHERE table_schema = ANY (current_schemas(false))
                  AND table_name = 'matches_matchresult'
                  AND column_name = 'is_draw'
              ) THEN
                EXECUTE 'ALTER TABLE matches_matchresult ALTER COLUMN is_draw DROP DEFAULT';
              END IF;
            END $$;
            """,
        ),
    ]
