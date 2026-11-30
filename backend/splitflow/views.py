from decimal import Decimal, ROUND_DOWN

from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from rest_framework.decorators import api_view

from accounts.models import Account
from .models import Bill, BillEntry, BillEntrySplit, BillUser
from .serializers import BillSerializer, BillEntrySerializer, UserJoinedBillSerializer


def _split_entry(entry, participant_ids=None):
    BillEntrySplit.objects.filter(entry=entry).delete()
    if participant_ids:
        participants = list(Account.objects.filter(id__in=participant_ids))
    else:
        participant_ids = entry.bill.members.filter(is_deleted=False).values_list("user_id", flat=True)
        participants = list(Account.objects.filter(id__in=participant_ids))

    if not participants:
        raise ValueError("At least one participant is required")

    participant_ids_set = {participant.id for participant in participants}
    member_count = BillUser.objects.filter(
        bill=entry.bill, user_id__in=participant_ids_set, is_deleted=False
    ).count()
    if member_count != len(participants):
        raise ValueError("Every participant must be a member of the bill")

    total_cents = int((entry.amount * 100).quantize(Decimal("0.01"), rounding=ROUND_DOWN))
    base, remainder = divmod(total_cents, len(participants))
    participants.sort(key=lambda participant: participant.id)

    for index, participant in enumerate(participants):
        cents = base + (1 if index < remainder else 0)
        BillEntrySplit.objects.create(entry=entry, user=participant, amount=Decimal(cents) / 100)


@api_view(["POST"])
def bill_list_create(request):
    account = Account.objects.filter(id=request.data.get("account_id")).first()
    if not account:
        return JsonResponse({"error": "Account not found"}, status=400)

    serializer = BillSerializer(data=request.data)
    if serializer.is_valid():
        bill = serializer.save(created_by=account)
        BillUser.objects.get_or_create(bill=bill, user=account)
        return JsonResponse(BillSerializer(bill).data, status=201)
    return JsonResponse(serializer.errors, status=400)


@api_view(["GET"])
def bills_by_user(request, account_id):
    bills = Bill.objects.filter(members__user_id=account_id, members__is_deleted=False).distinct()
    return JsonResponse(UserJoinedBillSerializer(bills, many=True).data, safe=False)


@api_view(["GET"])
def deleted_bills_by_user(request, account_id):
    bills = Bill.objects.filter(members__user_id=account_id, members__is_deleted=True).distinct()
    return JsonResponse(UserJoinedBillSerializer(bills, many=True).data, safe=False)


@api_view(["GET"])
def bill_detail(request, bill_id):
    bill = Bill.objects.filter(pk=bill_id).first()
    if not bill:
        return JsonResponse({"error": "Bill not found"}, status=404)
    return JsonResponse(BillSerializer(bill).data)


@api_view(["POST"])
def bill_entry_create(request, bill_id):
    bill = Bill.objects.filter(pk=bill_id).first()
    if not bill:
        return JsonResponse({"error": "Bill not found"}, status=404)

    account = Account.objects.filter(id=request.data.get("account_id")).first()
    if not account:
        return JsonResponse({"error": "Account not found"}, status=400)
    if not BillUser.objects.filter(bill=bill, user=account, is_deleted=False).exists():
        return JsonResponse({"error": "You are not a member of this bill"}, status=403)

    serializer = BillEntrySerializer(data=request.data)
    if not serializer.is_valid():
        return JsonResponse(serializer.errors, status=400)

    try:
        with transaction.atomic():
            entry = serializer.save(user=account, bill=bill)
            _split_entry(entry, request.data.get("participant_ids") or None)
    except ValueError as exc:
        return JsonResponse({"error": str(exc)}, status=400)
    return JsonResponse(BillEntrySerializer(entry).data, status=201)


@api_view(["PUT", "PATCH"])
def bill_entry_edit(request, entry_id):
    entry = BillEntry.objects.filter(pk=entry_id).first()
    if not entry:
        return JsonResponse({"error": "Entry not found"}, status=404)

    account_id = request.data.get("account_id")
    if entry.user_id != int(account_id or 0):
        return JsonResponse({"detail": "Not allowed."}, status=403)

    serializer = BillEntrySerializer(entry, data=request.data, partial=request.method == "PATCH")
    if not serializer.is_valid():
        return JsonResponse(serializer.errors, status=400)

    with transaction.atomic():
        entry = serializer.save()
        if "participant_ids" in request.data:
            _split_entry(entry, request.data.get("participant_ids") or None)
        elif not entry.splits.exists():
            _split_entry(entry)
    return JsonResponse(BillEntrySerializer(entry).data)


@api_view(["DELETE"])
def bill_entry_delete(request, entry_id):
    entry = BillEntry.objects.filter(pk=entry_id).first()
    if not entry:
        return JsonResponse({"error": "Entry not found"}, status=404)
    account_id = request.data.get("account_id")
    if entry.user_id != int(account_id or 0):
        return JsonResponse({"detail": "Not allowed."}, status=403)
    entry.delete()
    return JsonResponse({"message": "Bill entry deleted successfully"}, status=204)


@api_view(["PUT", "PATCH"])
def bill_edit(request, bill_id):
    bill = Bill.objects.filter(pk=bill_id).first()
    if not bill:
        return JsonResponse({"error": "Bill not found"}, status=404)
    serializer = BillSerializer(bill, data=request.data, partial=request.method == "PATCH")
    if serializer.is_valid():
        serializer.save()
        return JsonResponse(serializer.data)
    return JsonResponse(serializer.errors, status=400)


@api_view(["POST"])
def add_members(request, bill_id):
    bill = Bill.objects.filter(pk=bill_id).first()
    if not bill:
        return JsonResponse({"error": "Bill not found"}, status=404)
    account_ids = request.data.get("account_ids", [])
    if not isinstance(account_ids, list):
        return JsonResponse({"error": "account_ids must be a list"}, status=400)
    for account in Account.objects.filter(id__in=account_ids):
        BillUser.objects.update_or_create(
            bill=bill,
            user=account,
            defaults={"is_deleted": False, "deleted_on": None},
        )
    return JsonResponse(BillSerializer(bill).data)


@api_view(["GET"])
def settlement(request, bill_id):
    bill = Bill.objects.filter(pk=bill_id).first()
    if not bill:
        return JsonResponse({"error": "Bill not found"}, status=404)

    members = bill.members.filter(is_deleted=False).select_related("user")
    balances = {member.user_id: Decimal("0.00") for member in members}
    names = {member.user_id: member.user.username for member in members}

    for entry in bill.entries.select_related("user").prefetch_related("splits"):
        balances[entry.user_id] = balances.get(entry.user_id, Decimal("0.00")) + entry.amount
        for split in entry.splits.all():
            balances[split.user_id] = balances.get(split.user_id, Decimal("0.00")) - split.amount

    debtors = []
    creditors = []
    for account_id, balance in balances.items():
        if balance < 0:
            debtors.append({"account_id": account_id, "username": names[account_id], "amount": -balance})
        elif balance > 0:
            creditors.append({"account_id": account_id, "username": names[account_id], "amount": balance})

    transfers = []
    i = j = 0
    while i < len(debtors) and j < len(creditors):
        payment = min(debtors[i]["amount"], creditors[j]["amount"])
        transfers.append({
            "from_account_id": debtors[i]["account_id"], "from": debtors[i]["username"],
            "to_account_id": creditors[j]["account_id"], "to": creditors[j]["username"],
            "amount": f"{payment:.2f}",
        })
        debtors[i]["amount"] -= payment
        creditors[j]["amount"] -= payment
        if debtors[i]["amount"] == 0:
            i += 1
        if creditors[j]["amount"] == 0:
            j += 1

    return JsonResponse({
        "total": str(bill.spend),
        "balances": [{"account_id": account_id, "username": names[account_id], "balance": f"{balance:.2f}"}
                     for account_id, balance in sorted(balances.items(), key=lambda item: item[1])],
        "settlements": transfers,
    })


@api_view(["POST"])
def leave_bills(request, account_id):
    bill_ids = request.data.get("bill_ids", [])
    updated = BillUser.objects.filter(
        user_id=account_id,
        bill_id__in=bill_ids,
        is_deleted=False,
    ).update(is_deleted=True, deleted_on=timezone.now())
    return JsonResponse({"detail": f"Moved {updated} bills to deleted"})


@api_view(["POST"])
def restore_bill(request, account_id, bill_id):
    membership = BillUser.objects.filter(
        user_id=account_id,
        bill_id=bill_id,
        is_deleted=True,
    ).first()
    if not membership:
        return JsonResponse({"error": "Deleted bill not found"}, status=404)
    membership.is_deleted = False
    membership.deleted_on = None
    membership.save(update_fields=["is_deleted", "deleted_on"])
    return JsonResponse({"detail": "Bill restored"})
