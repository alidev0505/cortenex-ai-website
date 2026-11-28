import sys
import getpass
import argparse
from pathlib import Path

# Add backend directory to path
sys.path.insert(0, str(Path(__file__).parent))

from admin_auth import hash_password, validate_password_strength
from admin_db import _load_local_store, _save_local_store


def main():
    parser = argparse.ArgumentParser(description="Create or update a Cortenex AI admin account")
    parser.add_argument("--username", default="admin", help="Admin username")
    parser.add_argument("--email", default="admin@cortenexai.com", help="Admin email")
    parser.add_argument("--role", default="superadmin", choices=["superadmin", "admin", "editor"], help="Admin role")
    parser.add_argument("--password", default=None, help="Admin password (if omitted, prompts securely)")
    args = parser.parse_args()

    password = args.password
    if not password:
        password = getpass.getpass("Enter new strong admin password: ")
        confirm = getpass.getpass("Confirm password: ")
        if password != confirm:
            print("Error: Passwords do not match.")
            sys.exit(1)

    err = validate_password_strength(password)
    if err:
        print(f"Error: {err}")
        sys.exit(1)

    store = _load_local_store()
    users = store.get("admin_users", [])

    found = False
    for u in users:
        if u["username"].lower() == args.username.lower():
            u["password_hash"] = hash_password(password)
            u["email"] = args.email
            u["role"] = args.role
            u["token_version"] = int(u.get("token_version", 1)) + 1
            found = True
            break

    if not found:
        users.append({
            "id": f"admin-{len(users) + 1}",
            "username": args.username,
            "email": args.email,
            "password_hash": hash_password(password),
            "role": args.role,
            "token_version": 1,
        })

    store["admin_users"] = users
    _save_local_store(store)
    print(f"Admin account '{args.username}' updated securely (existing sessions invalidated).")


if __name__ == "__main__":
    main()
