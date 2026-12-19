from django.db import migrations, models
import django.db.models.deletion
from django.conf import settings

class Migration(migrations.Migration):
    dependencies = [('subscriptions', '0002_usersubscription'), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.AddField(model_name='usersubscription', name='orders_used', field=models.PositiveIntegerField(default=0)),
        migrations.AddField(model_name='usersubscription', name='updated_at', field=models.DateTimeField(auto_now=True)),
        migrations.CreateModel(name='SubscriptionPayment', fields=[
            ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
            ('razorpay_order_id', models.CharField(max_length=100, unique=True)),
            ('razorpay_payment_id', models.CharField(blank=True, max_length=100)),
            ('amount_paise', models.PositiveIntegerField()),
            ('currency', models.CharField(default='INR', max_length=3)),
            ('status', models.CharField(choices=[('CREATED', 'Created'), ('PAID', 'Paid'), ('FAILED', 'Failed')], default='CREATED', max_length=12)),
            ('created_at', models.DateTimeField(auto_now_add=True)),
            ('paid_at', models.DateTimeField(blank=True, null=True)),
            ('plan', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, to='subscriptions.subscriptionplan')),
            ('user', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='subscription_payments', to=settings.AUTH_USER_MODEL)),
        ]),
    ]
