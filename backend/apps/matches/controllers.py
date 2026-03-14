from io import BytesIO

from django.contrib.auth.hashers import check_password, make_password
from django.http import HttpResponse
from rest_framework import status

from .models import Match, MatchResult, Umpire
from .serializers import MatchResultSerializer, MatchSerializer


class ControllerError(Exception):
    def __init__(self, message, status_code=status.HTTP_400_BAD_REQUEST):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def get_queryset_for_umpire(umpire_id):
    queryset = Match.objects.all().order_by("-created_at")
    if not umpire_id:
        return queryset.none()
    return queryset.filter(umpire_id=umpire_id)


def create_match(data):
    umpire_id = data.get("umpire_id")
    if not umpire_id:
        raise ControllerError("umpire_id is required")

    try:
        umpire = Umpire.objects.get(id=umpire_id)
    except Umpire.DoesNotExist as exc:
        raise ControllerError("Invalid umpire_id") from exc

    payload = dict(data)
    payload.pop("umpire_id", None)
    serializer = MatchSerializer(data=payload)
    serializer.is_valid(raise_exception=True)
    serializer.save(umpire=umpire)
    return serializer.data


def start_match(match):
    match.status = "in_progress"
    match.save(update_fields=["status"])
    return MatchSerializer(match).data


def submit_result(match, validated_data):
    result = MatchResult.objects.create(
        match=match,
        team_a_score=validated_data["team_a_score"],
        team_b_score=validated_data["team_b_score"],
        winner=validated_data["winner"],
        final_result=validated_data.get("final_result"),
        match_log=validated_data.get("match_log"),
    )

    match.status = "completed"
    match.save(update_fields=["status"])

    return {
        "match": MatchSerializer(match).data,
        "result": MatchResultSerializer(result).data,
    }


def get_state(match):
    latest_result = MatchResult.objects.filter(match=match).order_by("-created_at").first()
    return {
        "id": match.id,
        "umpire_id": match.umpire_id,
        "team_a": match.team_a,
        "team_b": match.team_b,
        "venue": match.venue,
        "status": match.status,
        "created_at": match.created_at,
        "result": MatchResultSerializer(latest_result).data if latest_result else None,
    }


def mark_incomplete(match, reason=""):
    match.status = "incomplete"
    match.save(update_fields=["status"])
    return {"id": match.id, "status": match.status, "reason": reason}


def signup_umpire(name, email, password):
    if not all([name, email, password]):
        raise ControllerError("name, email and password are required")

    if Umpire.objects.filter(email=email).exists():
        raise ControllerError("Email already exists")

    umpire = Umpire.objects.create(
        name=name,
        email=email,
        password=make_password(password),
    )
    return {"message": "Signup successful", "umpire_id": umpire.id, "name": umpire.name}


def login_umpire(email, password):
    if not email or not password:
        raise ControllerError("email and password are required")

    try:
        umpire = Umpire.objects.get(email=email)
    except Umpire.DoesNotExist as exc:
        raise ControllerError("Invalid credentials") from exc

    if not check_password(password, umpire.password):
        raise ControllerError("Invalid credentials")

    return {"message": "Login successful", "umpire_id": umpire.id, "name": umpire.name}


def get_umpire_matches_payload(umpire_id):
    if not Umpire.objects.filter(id=umpire_id).exists():
        raise ControllerError("Umpire not found", status_code=status.HTTP_404_NOT_FOUND)

    matches = Match.objects.filter(umpire_id=umpire_id).order_by("-created_at")
    result_map = {}
    for result in MatchResult.objects.filter(match__umpire_id=umpire_id).order_by("-created_at"):
        if result.match_id not in result_map:
            result_map[result.match_id] = result

    payload = []
    for match in matches:
        result = result_map.get(match.id)
        winner_name = None
        if result:
            winner_name = (
                match.team_a
                if result.winner == 1
                else match.team_b
                if result.winner == 2
                else "Draw"
            )

        payload.append(
            {
                "match_id": match.id,
                "umpire_id": match.umpire_id,
                "team_a": match.team_a,
                "team_b": match.team_b,
                "venue": match.venue,
                "status": match.status,
                "date": match.created_at,
                "result": (
                    {
                        "id": result.id,
                        "team_a_score": result.team_a_score,
                        "team_b_score": result.team_b_score,
                        "winner": result.winner,
                        "winner_name": winner_name,
                        "final_result": result.final_result,
                        "match_log": result.match_log,
                        "created_at": result.created_at,
                    }
                    if result
                    else None
                ),
            }
        )

    return {"matches": payload}


def _format_seconds_mmss(seconds):
    if seconds is None:
        return ""
    try:
        total = max(int(seconds), 0)
    except (TypeError, ValueError):
        return ""
    mins, secs = divmod(total, 60)
    return f"{mins:02d}:{secs:02d}"


def _resolve_attacker_name(attacker, team_a, team_b):
    if attacker == "A":
        return team_a
    if attacker == "B":
        return team_b
    if isinstance(attacker, str):
        return attacker
    return ""


def _build_turn_rows(match, final_result, match_log):
    all_turns = []
    if isinstance(final_result, dict):
        turns = final_result.get("allTurns")
        if isinstance(turns, list) and turns:
            all_turns = turns
        else:
            inning1 = final_result.get("inning1Breakdown")
            inning2 = final_result.get("inning2Breakdown")
            if isinstance(inning1, list):
                all_turns.extend(inning1)
            if isinstance(inning2, list):
                all_turns.extend(inning2)

    if not all_turns and isinstance(match_log, list):
        for log in match_log:
            if not isinstance(log, dict):
                continue
            score = log.get("score") if isinstance(log.get("score"), dict) else {}
            queue = log.get("queue") if isinstance(log.get("queue"), list) else []
            all_turns.append(
                {
                    "inning": log.get("inning"),
                    "turn": log.get("turn"),
                    "attacker": log.get("attacker"),
                    "scoreA": score.get("A", 0),
                    "scoreB": score.get("B", 0),
                    "outs": len(queue),
                }
            )

    normalized = []
    for idx, turn in enumerate(all_turns, start=1):
        if not isinstance(turn, dict):
            continue
        attacker_name = _resolve_attacker_name(turn.get("attacker"), match.team_a, match.team_b)
        defending_name = (
            match.team_b
            if attacker_name == match.team_a
            else match.team_a
            if attacker_name == match.team_b
            else ""
        )
        normalized.append(
            {
                "phase": idx,
                "inning": turn.get("inning") or "",
                "turn": turn.get("turn") or "",
                "attacker": attacker_name,
                "defender": defending_name,
                "score_a": turn.get("scoreA", 0),
                "score_b": turn.get("scoreB", 0),
                "outs": turn.get("outs", 0),
            }
        )
    return normalized


def _build_wicket_rows(match, match_log):
    if not isinstance(match_log, list):
        return []

    rows = []
    for log in match_log:
        if not isinstance(log, dict):
            continue

        queue = log.get("queue") if isinstance(log.get("queue"), list) else []
        attacker_name = _resolve_attacker_name(log.get("attacker"), match.team_a, match.team_b)
        inning = log.get("inning") or ""
        turn = log.get("turn") or ""

        for q in queue:
            if not isinstance(q, dict):
                continue
            wicket = q.get("wicket") if isinstance(q.get("wicket"), dict) else {}
            rows.append(
                {
                    "inning": inning,
                    "turn": turn,
                    "attacker": attacker_name,
                    "jersey": q.get("jersey", ""),
                    "out_time": _format_seconds_mmss(q.get("outTime")),
                    "wicket_type": wicket.get("type", ""),
                    "out_by": wicket.get("attackerJersey", ""),
                    "warning_reason": wicket.get("warningReason", ""),
                }
            )
    return rows


def export_match_excel_response(match_id, umpire_id):
    if not umpire_id:
        raise ControllerError("umpire_id is required")

    match = Match.objects.filter(id=match_id, umpire_id=umpire_id).first()
    if not match:
        raise ControllerError("Match not found", status_code=status.HTTP_404_NOT_FOUND)

    latest_result = MatchResult.objects.filter(match=match).order_by("-created_at").first()
    if not latest_result:
        raise ControllerError("Match result not found", status_code=status.HTTP_404_NOT_FOUND)

    if match.status != "completed":
        raise ControllerError(
            "Export is available only for completed matches",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    final_result = latest_result.final_result if isinstance(latest_result.final_result, dict) else {}
    match_log = latest_result.match_log if isinstance(latest_result.match_log, list) else []
    turn_rows = _build_turn_rows(match, final_result, match_log)
    wicket_rows = _build_wicket_rows(match, match_log)

    team_a_total = (
        final_result.get("totalA", latest_result.team_a_score)
        if isinstance(final_result, dict)
        else latest_result.team_a_score
    )
    team_b_total = (
        final_result.get("totalB", latest_result.team_b_score)
        if isinstance(final_result, dict)
        else latest_result.team_b_score
    )

    if isinstance(final_result, dict) and final_result.get("winner"):
        winner_name = final_result.get("winner")
    else:
        winner_name = match.team_a if latest_result.winner == 1 else match.team_b if latest_result.winner == 2 else "Draw"

    import openpyxl

    workbook = openpyxl.Workbook()
    sheet = workbook.active
    sheet.title = "Match Result"

    sheet.append(["MATCH INFORMATION"])
    sheet.append(["Match ID", match.id])
    sheet.append(["Team A", match.team_a])
    sheet.append(["Team B", match.team_b])
    sheet.append(["Venue", match.venue])
    sheet.append(["Status", match.status])
    sheet.append(["Umpire", match.umpire.name if match.umpire else ""])
    sheet.append(["Created At", match.created_at.strftime("%Y-%m-%d %H:%M:%S")])
    sheet.append([])

    sheet.append(["INNINGS DATA (ALL 4 PHASES)"])
    sheet.append(
        [
            "Phase",
            "Inning",
            "Turn",
            "Attacking Team",
            "Defending Team",
            f"{match.team_a} Score",
            f"{match.team_b} Score",
            "Players Out",
        ]
    )

    if turn_rows:
        for row in turn_rows:
            sheet.append(
                [
                    row["phase"],
                    row["inning"],
                    row["turn"],
                    row["attacker"],
                    row["defender"],
                    row["score_a"],
                    row["score_b"],
                    row["outs"],
                ]
            )
    else:
        sheet.append(["No inning/turn breakdown available"])

    if wicket_rows:
        sheet.append([])
        sheet.append(["PLAYER WICKET DETAILS"])
        sheet.append(
            [
                "Inning",
                "Turn",
                "Attacking Team",
                "Jersey",
                "Out Time (MM:SS)",
                "Wicket Type",
                "Out By (Attacker Jersey)",
                "Warning Reason",
            ]
        )
        for row in wicket_rows:
            sheet.append(
                [
                    row["inning"],
                    row["turn"],
                    row["attacker"],
                    row["jersey"],
                    row["out_time"],
                    row["wicket_type"],
                    row["out_by"],
                    row["warning_reason"],
                ]
            )

    sheet.append([])
    sheet.append(["FINAL RESULT"])
    sheet.append([f"{match.team_a} Total", team_a_total])
    sheet.append([f"{match.team_b} Total", team_b_total])
    sheet.append(["Winner", winner_name])

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    response = HttpResponse(
        output.read(),
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )
    response["Content-Disposition"] = f'attachment; filename="match_result_{match.id}.xlsx"'
    return response

