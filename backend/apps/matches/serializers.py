from rest_framework import serializers

from .models import Match, MatchResult


class MatchResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatchResult
        fields = [
            "id",
            "match",
            "team_a_score",
            "team_b_score",
            "winner",
            "final_result",
            "match_log",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class MatchSerializer(serializers.ModelSerializer):
    result = serializers.SerializerMethodField()
    umpire_id = serializers.IntegerField(source="umpire.id", read_only=True)

    class Meta:
        model = Match
        fields = ["id", "umpire_id", "team_a", "team_b", "venue", "status", "created_at", "result"]
        read_only_fields = ["id", "umpire_id", "created_at", "result"]

    def get_result(self, obj):
        latest = MatchResult.objects.filter(match=obj).order_by("-created_at").first()
        if not latest:
            return None
        return MatchResultSerializer(latest).data


class SubmitMatchResultSerializer(serializers.Serializer):
    team_a_score = serializers.IntegerField()
    team_b_score = serializers.IntegerField()
    winner = serializers.IntegerField()
    final_result = serializers.JSONField(required=False)
    match_log = serializers.JSONField(required=False)


class MarkIncompleteSerializer(serializers.Serializer):
    reason = serializers.CharField(required=False, allow_blank=True, default="")
