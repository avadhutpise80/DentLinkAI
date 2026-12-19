
from django.urls import path

from .views import (
    NotificationListView,
    UnreadNotificationCountView,
    NotificationMarkReadView,
    MarkAllNotificationsReadView,
)

urlpatterns = [
    path("", NotificationListView.as_view()),
    path("unread-count/", UnreadNotificationCountView.as_view()),
    path("mark-all-read/", MarkAllNotificationsReadView.as_view()),
    path("<int:pk>/read/", NotificationMarkReadView.as_view()),
]
