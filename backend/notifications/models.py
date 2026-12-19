
from django.db import models
from accounts.models import User
from orders.models import Order


class Notification(models.Model):

    class Type(models.TextChoices):
        NEW_ORDER = "NEW_ORDER", "New Order"
        ORDER_UPDATE = "ORDER_UPDATE", "Order Update"
        NEW_MESSAGE = "NEW_MESSAGE", "New Message"

    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    order = models.ForeignKey(
        Order,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications"
    )

    title = models.CharField(max_length=200)
    message = models.TextField()

    notification_type = models.CharField(
        max_length=20,
        choices=Type.choices
    )

    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.recipient.email} - {self.title}"
