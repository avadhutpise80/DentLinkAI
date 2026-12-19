
from django.db import models
from accounts.models import User
from patients.models import Patient
from materials.models import Material


class Order(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        ACCEPTED = "ACCEPTED", "Accepted"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        READY = "READY", "Ready"
        DELIVERED = "DELIVERED", "Delivered"
        CANCELLED = "CANCELLED", "Cancelled"

    dentist = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="orders"
    )

    lab = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="lab_orders"
    )

    patient = models.ForeignKey(
        Patient,
        on_delete=models.CASCADE,
        related_name="orders"
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )

    total_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0
    )

    # Lab sets this after accepting the order
    expected_delivery = models.DateField(
        null=True,
        blank=True
    )

    # Lab provides this when delivery is delayed
    delay_reason = models.TextField(
        blank=True
    )

    delivered_at = models.DateTimeField(
        null=True,
        blank=True
    )

    # Dentist's note when creating the order
    note = models.TextField(
        blank=True
    )

    # Reason provided when cancelling a pending order
    cancellation_reason = models.TextField(
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Order #{self.id}"


class OrderItem(models.Model):

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="items"
    )

    tooth_number = models.CharField(
        max_length=20
    )

    material = models.ForeignKey(
        Material,
        on_delete=models.PROTECT
    )

    quantity = models.PositiveIntegerField(
        default=1
    )

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    def __str__(self):
        return f"Order {self.order.id} - Tooth {self.tooth_number}"


class OrderMessage(models.Model):

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name="messages"
    )

    sender = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="order_messages"
    )

    message = models.TextField()

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"Order {self.order.id} - {self.sender.email}"
