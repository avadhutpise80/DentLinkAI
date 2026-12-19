import hashlib, hmac, json
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
from .models import SubscriptionPayment, UserSubscription

class PaymentConfigurationError(Exception): pass

def client():
    try:
        import razorpay
    except ImportError as exc:
        raise PaymentConfigurationError('Install the razorpay package.') from exc
    key_id = getattr(settings, 'RAZORPAY_KEY_ID', '')
    key_secret = getattr(settings, 'RAZORPAY_KEY_SECRET', '')
    if not key_id or not key_secret: raise PaymentConfigurationError('Razorpay keys are not configured.')
    return razorpay.Client(auth=(key_id, key_secret))

def activate_subscription(payment):
    """Idempotently activate the purchased plan and reset its fixed order quota."""
    from django.db import transaction
    with transaction.atomic():
        payment = SubscriptionPayment.objects.select_for_update().select_related('plan','user').get(pk=payment.pk)
        if payment.status == SubscriptionPayment.Status.PAID:
            return
        today = timezone.localdate()
        UserSubscription.objects.update_or_create(
            user=payment.user,
            defaults={
                'plan': payment.plan,
                'start_date': today,
                'end_date': today + timedelta(days=payment.plan.duration_days),
                'is_active': True,
                'orders_used': 0,
            }
        )
        payment.status = SubscriptionPayment.Status.PAID
        payment.paid_at = timezone.now()
        payment.save(update_fields=['status','paid_at'])

def verify_checkout_signature(order_id, payment_id, signature):
    secret = getattr(settings, 'RAZORPAY_KEY_SECRET', '')
    if not secret: raise PaymentConfigurationError('Razorpay secret is not configured.')
    message = f'{order_id}|{payment_id}'.encode()
    expected = hmac.new(secret.encode(), message, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, str(signature))

def verify_webhook_signature(body, signature):
    secret = getattr(settings, 'RAZORPAY_WEBHOOK_SECRET', '')
    if not secret: raise PaymentConfigurationError('Razorpay webhook secret is not configured.')
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, str(signature))
