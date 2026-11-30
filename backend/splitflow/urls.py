from django.urls import path

from . import views

urlpatterns = [
    path("create-bill", views.bill_list_create, name="bill-list-create"),
    path("<int:bill_id>/bill-details", views.bill_detail, name="bill-detail"),
    path("<int:bill_id>/bill-edit", views.bill_edit, name="bill-edit"),
    path("<int:bill_id>/members", views.add_members, name="bill-members"),
    path("<int:bill_id>/settlement", views.settlement, name="bill-settlement"),
    path("<int:account_id>/bill-leave", views.leave_bills, name="bill-leave"),
    path("<int:account_id>/bills-deleted", views.deleted_bills_by_user, name="bills-deleted"),
    path("<int:account_id>/<int:bill_id>/bill-restore", views.restore_bill, name="bill-restore"),
    path("<int:bill_id>/bills/entries", views.bill_entry_create, name="bill-entry-create"),
    path("<int:entry_id>/bill-entries/edit", views.bill_entry_edit, name="bill-entry-edit"),
    path("<int:entry_id>/bill-entries/delete", views.bill_entry_delete, name="bill-entry-delete"),
    path("<int:account_id>/bills-by-user", views.bills_by_user, name="bills-by-user"),
]
