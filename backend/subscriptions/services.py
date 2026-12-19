
from datetime import timedelta

from django.utils import timezone

from accounts.models import User
from .models import SubscriptionPlan, UserSubscription


def start_free_trial(user):
    """Create the default five-order Free subscription for a new Dentist or Lab."""

    if user.role not in (User.Role.DENTIST, User.Role.LAB):
        return None

    plan, _ = SubscriptionPlan.objects.get_or_create(
        name="Free",
        defaults={
            "price": 0,
            "order_limit": 5,
            "duration_days": 365,
            "is_active": True,
        },
    )

    changed = []

    if plan.price != 0:
        plan.price = 0
        changed.append("price")

    if plan.order_limit != 5:
        plan.order_limit = 5
        changed.append("order_limit")

    if plan.duration_days != 365:
        plan.duration_days = 365
        changed.append("duration_days")

    if not plan.is_active:
        plan.is_active = True
        changed.append("is_active")

    if changed:
        plan.save(update_fields=changed)

    today = timezone.localdate()

    subscription, _ = UserSubscription.objects.get_or_create(
        user=user,
        defaults={
            "plan": plan,
            "start_date": today,
            "end_date": today + timedelta(days=plan.duration_days),
            "is_active": True,
            "orders_used": 0,
        },
    )

    return subscription


def get_subscription_orders_used(user, subscription):
    """
    Return non-cancelled orders counted against the user's current subscription.

    Free plans count orders from the subscription start date.
    Paid plans count orders created after the latest successful payment
    for the current plan.
    """

    from orders.models import Order
    from .models import SubscriptionPayment

    role_field = "dentist" if user.role == User.Role.DENTIST else "lab"

    filters = {
        role_field: user,
        "created_at__date__lte": subscription.end_date,
    }

    if subscription.plan.price > 0:
        latest_payment = (
            SubscriptionPayment.objects.filter(
                user=user,
                plan=subscription.plan,
                status=SubscriptionPayment.Status.PAID,
                paid_at__isnull=False,
            )
            .order_by("-paid_at")
            .first()
        )

        if latest_payment:
            filters["created_at__gt"] = latest_payment.paid_at
        else:
            filters["created_at__date__gte"] = subscription.start_date
    else:
        filters["created_at__date__gte"] = subscription.start_date

    return (
        Order.objects.filter(**filters)
        .exclude(status=Order.Status.CANCELLED)
        .count()
    )
