# Generated migration for recoverable deleted bills
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("splitflow", "0007_alter_billentrysplit_entry_and_more"),
    ]

    operations = [
        migrations.AddField(
            model_name="billuser",
            name="deleted_on",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="billuser",
            name="is_deleted",
            field=models.BooleanField(default=False),
        ),
    ]
