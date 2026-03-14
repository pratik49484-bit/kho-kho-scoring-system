from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import MatchViewSet, export_match_excel, login_umpire, signup_umpire, umpire_matches


router = DefaultRouter()
router.register("matches", MatchViewSet, basename="matches")

urlpatterns = [
    path("umpire/signup/", signup_umpire),
    path("umpire/login/", login_umpire),
    path("umpire-matches/<int:umpire_id>/", umpire_matches),
    path("export-match-excel/<int:match_id>/", export_match_excel),
    path("", include(router.urls)),
]
