import json
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
seed = json.loads((ROOT / "src" / "data" / "seed.json").read_text(encoding="utf-8"))
ns = uuid.UUID("8f3c1a20-6b4e-4d91-9c2a-11a0b0c0d0e0")


def uid(kind: str, key: str) -> str:
    return str(uuid.uuid5(ns, f"{kind}:{key}"))


def sql_str(value):
    if value is None:
        return "null"
    return "'" + str(value).replace("'", "''") + "'"


lines = ["-- Seed dari Template_Transaksi_Steam_Mobil_Motor_v4.xlsx", "begin;"]

cat_ids = {}
for category in seed["categories"]:
    cid = uid("cat", category["name"])
    cat_ids[category["name"]] = cid
    lines.append(
        "insert into public.categories (id, name) values "
        f"('{cid}', {sql_str(category['name'])}) on conflict (name) do nothing;"
    )

prod_ids = {}
for product in seed["products"]:
    pid = uid("prod", product["name"])
    prod_ids[product["name"]] = pid
    lines.append(
        "insert into public.products (id, category_id, name, price, is_active, sort_order) values "
        f"('{pid}', '{cat_ids[product['category']]}', {sql_str(product['name'])}, {product['price']}, true, {product['sort_order']}) "
        "on conflict (name) do nothing;"
    )

emp_ids = {}
for employee in seed["employees"]:
    eid = uid("emp", employee["name"])
    emp_ids[employee["name"]] = eid
    lines.append(
        "insert into public.employees (id, name, daily_allowance, commission_rate, bonus_rate, bonus_base, is_active) values "
        f"('{eid}', {sql_str(employee['name'])}, {employee['daily_allowance']}, {employee['commission_rate']}, {employee['bonus_rate']}, {sql_str(employee['bonus_base'])}, true) "
        "on conflict (name) do nothing;"
    )

expcat_ids = {}
for category in seed["expense_categories"]:
    cid = uid("expcat", category["name"])
    expcat_ids[category["name"]] = cid
    emp = f"'{emp_ids[category['employee_name']]}'" if category["employee_name"] else "null"
    lines.append(
        "insert into public.expense_categories (id, name, kind, employee_id) values "
        f"('{cid}', {sql_str(category['name'])}, {sql_str(category['kind'])}, {emp}) "
        "on conflict (name) do nothing;"
    )

for tx in seed["transactions"]:
    tid = uid("tx", str(tx["no"]))
    receipt = f"SB-{tx['date'].replace('-', '')}-{tx['no']:04d}"
    worker1 = tx["worker1"]
    worker2 = tx["worker2"]
    if worker1 and worker2 and worker1 != worker2:
        status = "Berdua"
    elif worker1 or worker2:
        status = "Sendiri"
    else:
        status = "Belum Diisi"
    values = [
        f"'{tid}'",
        sql_str(receipt),
        sql_str(tx["date"]),
        sql_str(tx["plate"]),
        f"'{prod_ids[tx['service']]}'",
        sql_str(tx["service"]),
        sql_str(tx["category"]),
        str(tx["amount"]),
        sql_str(tx["payment"]),
        f"'{emp_ids[worker1]}'" if worker1 else "null",
        f"'{emp_ids[worker2]}'" if worker2 else "null",
        sql_str(worker1) if worker1 else "null",
        sql_str(worker2) if worker2 else "null",
        sql_str(status),
        sql_str(tx["notes"]),
    ]
    lines.append(
        "insert into public.transactions (id, receipt_no, transacted_on, plate, product_id, product_name, category_name, amount, payment_method, worker1_id, worker2_id, worker1_name, worker2_name, work_status, notes) values ("
        + ", ".join(values)
        + ") on conflict (receipt_no) do nothing;"
    )

kind_by_name = {item["name"]: item for item in seed["expense_categories"]}
for expense in seed["expenses"]:
    eid = uid("exp", str(expense["no"]))
    meta = kind_by_name[expense["category"]]
    employee_name = meta["employee_name"]
    values = [
        f"'{eid}'",
        sql_str(expense["date"]),
        f"'{expcat_ids[expense['category']]}'",
        sql_str(expense["category"]),
        sql_str(meta["kind"]),
        f"'{emp_ids[employee_name]}'" if employee_name else "null",
        sql_str(expense["description"]),
        str(expense["amount"]),
        sql_str(expense["payment"]),
        sql_str(expense["notes"]),
    ]
    lines.append(
        "insert into public.expenses (id, spent_on, expense_category_id, category_name, kind, employee_id, description, amount, payment_method, notes) values ("
        + ", ".join(values)
        + ");"
    )

lines.append("update public.shop_settings set shop_name = 'Steam And Beans' where id = 1;")
lines.append("commit;")
(ROOT / "supabase" / "seed.sql").write_text("\n".join(lines) + "\n", encoding="utf-8")
print(f"wrote {len(lines)} lines")
