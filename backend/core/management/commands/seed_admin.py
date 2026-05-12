import os
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

User = get_user_model()


class Command(BaseCommand):
    help = 'Seed the default admin user from environment variables.'

    def handle(self, *args, **options):
        email = os.getenv('ADMIN_EMAIL', 'admin@example.com').lower()
        password = os.getenv('ADMIN_PASSWORD', 'admin123')
        name = os.getenv('ADMIN_NAME', 'Administrator')

        if User.objects.filter(email=email).exists():
            self.stdout.write(self.style.WARNING(f'Admin user {email} already exists.'))
            return

        User.objects.create_user(email=email, name=name, password=password, role='admin', is_staff=True, is_superuser=True)
        self.stdout.write(self.style.SUCCESS(f'Created admin user: {email}'))
