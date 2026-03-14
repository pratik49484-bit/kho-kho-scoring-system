from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response

from .controllers import (
    ControllerError,
    create_match,
    export_match_excel_response,
    get_queryset_for_umpire,
    get_state,
    get_umpire_matches_payload,
    login_umpire as login_umpire_controller,
    mark_incomplete,
    signup_umpire as signup_umpire_controller,
    start_match,
    submit_result,
)
from .models import Match
from .serializers import (
    MarkIncompleteSerializer,
    MatchSerializer,
    SubmitMatchResultSerializer,
)


class MatchViewSet(viewsets.ModelViewSet):
    queryset = Match.objects.all().order_by("-created_at")
    serializer_class = MatchSerializer

    def get_queryset(self):
        umpire_id = self.request.query_params.get("umpire_id")
        return get_queryset_for_umpire(umpire_id)

    def create(self, request, *args, **kwargs):
        try:
            payload = create_match(request.data)
        except ControllerError as exc:
            return Response({"error": exc.message}, status=exc.status_code)
        return Response(payload, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def start_match(self, request, pk=None):
        match = self.get_object()
        payload = start_match(match)
        return Response(payload, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"])
    def submit_result(self, request, pk=None):
        match = self.get_object()
        serializer = SubmitMatchResultSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payload = submit_result(match, serializer.validated_data)
        return Response(payload, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["get"])
    def state(self, request, pk=None):
        match = self.get_object()
        payload = get_state(match)
        return Response(payload, status=status.HTTP_200_OK)

    @action(detail=True, methods=["post"])
    def mark_incomplete(self, request, pk=None):
        match = self.get_object()
        serializer = MarkIncompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payload = mark_incomplete(match, serializer.validated_data.get("reason", ""))
        return Response(payload, status=status.HTTP_200_OK)


@api_view(["POST"])
def signup_umpire(request):
    try:
        payload = signup_umpire_controller(
            request.data.get("name"),
            request.data.get("email"),
            request.data.get("password"),
        )
    except ControllerError as exc:
        return Response({"error": exc.message}, status=exc.status_code)
    return Response(payload, status=status.HTTP_201_CREATED)


@api_view(["POST"])
def login_umpire(request):
    try:
        payload = login_umpire_controller(
            request.data.get("email"),
            request.data.get("password"),
        )
    except ControllerError as exc:
        return Response({"error": exc.message}, status=exc.status_code)
    return Response(payload, status=status.HTTP_200_OK)


@api_view(["GET"])
def umpire_matches(request, umpire_id):
    try:
        payload = get_umpire_matches_payload(umpire_id)
    except ControllerError as exc:
        return Response({"error": exc.message}, status=exc.status_code)
    return Response(payload, status=status.HTTP_200_OK)


@api_view(["GET"])
def export_match_excel(request, match_id):
    try:
        return export_match_excel_response(match_id, request.query_params.get("umpire_id"))
    except ControllerError as exc:
        return Response({"error": exc.message}, status=exc.status_code)
