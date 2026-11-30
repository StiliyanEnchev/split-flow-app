# This migration was accidentally created as a duplicate of 0006.
# Keep a no-op migration depending on 0006 so databases that already pulled
# this file have a valid, linear migration graph.
from django.db import migrations


class Migration(migrations.Migration):
    dependencies = [
        ("splitflow", "0006_bill_splitting"),
    ]

    operations = []
