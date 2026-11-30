from django.http import JsonResponse, HttpResponse
from rest_framework.decorators import api_view
from rest_framework import status
from django.contrib.auth.hashers import make_password, check_password

from .models import Account
from .serializers import AccountSerializer


def home(request):
    return HttpResponse("Backend running")


@api_view(["GET"])
def account_list(request):
    return JsonResponse(AccountSerializer(Account.objects.all(), many=True).data, safe=False)


@api_view(["POST"])
def account_create(request):
    data = request.data.copy()
    data["password"] = make_password(data.get("password", ""))
    serializer = AccountSerializer(data=data)
    if serializer.is_valid():
        account = serializer.save()
        return JsonResponse({"id": account.id, "username": account.username, "email": account.email}, status=201)
    return JsonResponse(serializer.errors, status=400)


@api_view(["GET"])
def account_detail(request, pk):
    account = Account.objects.filter(pk=pk).first()
    if not account:
        return JsonResponse({"error": "Account not found"}, status=404)
    return JsonResponse(AccountSerializer(account).data)


@api_view(["POST"])
def account_login(request):
    email = request.data.get("email")
    password = request.data.get("password")
    if not email or not password:
        return JsonResponse({"error": "Email and password are required."}, status=400)
    account = Account.objects.filter(email=email).first()
    if not account or not check_password(password, account.password):
        return JsonResponse({"error": "Invalid email or password"}, status=401)
    return JsonResponse({"message": "Login successful", "user_id": account.id, "username": account.username, "email": account.email})
