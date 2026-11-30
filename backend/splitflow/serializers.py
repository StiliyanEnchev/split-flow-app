from rest_framework import serializers

from .models import Bill, BillEntry, BillEntrySplit, BillUser


class BillEntrySplitSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = BillEntrySplit
        fields = ["user_id", "username", "amount"]


class BillEntrySerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    user = serializers.CharField(source="user.username", read_only=True)
    splits = BillEntrySplitSerializer(many=True, read_only=True)

    class Meta:
        model = BillEntry
        fields = ["id", "user_id", "user", "amount", "notes", "added_on", "splits"]


class BillMemberSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = BillUser
        fields = ["id", "username", "email", "joined_on"]


class BillSerializer(serializers.ModelSerializer):
    created_by = serializers.CharField(source="created_by.username", read_only=True)
    entries = BillEntrySerializer(many=True, read_only=True)
    members = BillMemberSerializer(many=True, read_only=True)
    created_on = serializers.SerializerMethodField()

    class Meta:
        model = Bill
        fields = ["id", "title", "created_by", "created_on", "is_closed", "entries", "members", "location", "spend"]

    def get_created_on(self, obj):
        return obj.created_on.date()


class UserJoinedBillSerializer(serializers.ModelSerializer):
    created_on = serializers.SerializerMethodField()
    created_by = serializers.SerializerMethodField()

    class Meta:
        model = Bill
        fields = ["id", "title", "created_on", "is_closed", "location", "spend", "created_by"]

    def get_created_on(self, obj):
        return obj.created_on.date()

    def get_created_by(self, obj):
        return obj.created_by.username
