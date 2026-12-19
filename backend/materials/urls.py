
from django.urls import path

from .views import (
    MaterialListCreateView,
    MaterialDetailView,
    LabMaterialPriceView,
    LabMaterialPriceDetailView,
)

from .lab_views import (
    BrowseLabsView,
    MatchLabsByMaterialsView,
)
from .lab_views import BrowseLabsView, MatchLabsByMaterialsView

urlpatterns = [
    path("", MaterialListCreateView.as_view()),
    path("<int:pk>/", MaterialDetailView.as_view()),

    # Dentist APIs
    path("labs/", BrowseLabsView.as_view()),
    path("match-labs/", MatchLabsByMaterialsView.as_view()),

    # Material pricing APIs
    path("pricing/", LabMaterialPriceView.as_view()),
    path("pricing/<int:pk>/", LabMaterialPriceDetailView.as_view()),
    path("match-labs/", MatchLabsByMaterialsView.as_view()),
]
