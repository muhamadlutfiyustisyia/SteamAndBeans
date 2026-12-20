import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
lines = (ROOT / "supabase" / "seed.sql").read_text(encoding="utf-8").splitlines()

tx = [line for line in lines if line.startswith("insert into public.transactions")]
exp = [line for line in lines if line.startswith("insert into public.expenses")]
(ROOT / "supabase" / "seed_transactions.sql").write_text("\n".join(tx) + "\n", encoding="utf-8")
(ROOT / "supabase" / "seed_expenses.sql").write_text("\n".join(exp) + "\nupdate public.shop_settings set shop_name = 'Steam And Beans' where id = 1;\n", encoding="utf-8")
print(f"transactions={len(tx)} expenses={len(exp)}")
print("tx bytes", (ROOT / "supabase" / "seed_transactions.sql").stat().st_size)
print("exp bytes", (ROOT / "supabase" / "seed_expenses.sql").stat().st_size)
