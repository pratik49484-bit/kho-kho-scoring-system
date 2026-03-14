from django.db import models


class Umpire(models.Model):
    name = models.CharField(max_length=200)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class Match(models.Model):
    umpire = models.ForeignKey(
        Umpire,
        on_delete=models.CASCADE,
        related_name="matches",
        null=True,
        blank=True,
    )
    team_a = models.CharField(max_length=200)
    team_b = models.CharField(max_length=200)
    venue = models.CharField(max_length=200)
    status = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.team_a} vs {self.team_b} ({self.status})"


class MatchResult(models.Model):
    match = models.ForeignKey(Match, on_delete=models.CASCADE)
    team_a_score = models.IntegerField()
    team_b_score = models.IntegerField()
    winner = models.IntegerField()
    final_result = models.JSONField(null=True, blank=True)
    match_log = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"MatchResult<{self.match_id}> A:{self.team_a_score} B:{self.team_b_score}"
