"""Grant the super_admin Role to one existing, email-confirmed account.

Used to bootstrap the first super admin on a fresh database; after that, super admins
invite others from the admin app. Needs SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.

    uv run python scripts/promote_super_admin.py someone@example.com
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.supabase import get_supabase_admin  # noqa: E402


def main(email: str) -> int:
    email = email.strip().lower()
    supabase = get_supabase_admin()

    page, user = 1, None
    while user is None:
        users = supabase.auth.admin.list_users(page=page, per_page=1000)
        if not users:
            break
        user = next((u for u in users if (u.email or "").lower() == email), None)
        page += 1

    if user is None:
        print(f"No account found for {email}. Sign up first, then rerun.")
        return 1
    if not getattr(user, "email_confirmed_at", None):
        print(f"{email} has not confirmed their email address; refusing to promote it.")
        return 1

    if input(f"Grant super_admin to {email} ({user.id})? Type 'yes' to continue: ").strip() != "yes":
        print("Aborted.")
        return 1

    res = supabase.table("profiles").update({"role": "super_admin"}).eq("id", user.id).execute()
    if not res.data:
        print("Profile row not found; nothing changed.")
        return 1
    print(f"{email} is now a super_admin.")
    return 0


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(__doc__)
        sys.exit(2)
    sys.exit(main(sys.argv[1]))
