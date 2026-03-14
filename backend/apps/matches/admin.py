from django.contrib import admin

from .models import Match, MatchResult, Umpire


@admin.register(Umpire)
class UmpireAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "email", "created_at")
    search_fields = ("name", "email")


@admin.register(Match)
class MatchAdmin(admin.ModelAdmin):
    list_display = ("id", "umpire", "team_a", "team_b", "venue", "status", "created_at")
    search_fields = ("team_a", "team_b", "venue", "status", "umpire__name", "umpire__email")
    list_filter = ("status",)


@admin.register(MatchResult)
class MatchResultAdmin(admin.ModelAdmin):
    list_display = ("id", "match", "team_a_score", "team_b_score", "winner", "created_at")
    list_filter = ("winner",)
    search_fields = ("match__team_a", "match__team_b")
