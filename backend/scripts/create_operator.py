"""
Create an individual operator account with NO default passwords.
Usage:
  cd backend
  python scripts/create_operator.py --username akash --full-name "Akash" --role owner
Or non-interactively via environment variable OPERATOR_PASSWORD:
  $env:OPERATOR_PASSWORD="YourStrongPassword123!"
  python scripts/create_operator.py --username akash --role owner
"""
import argparse
import getpass
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app import create_app
from models import AdminUser, db
from services.auth_service import hash_password


def main():
    parser = argparse.ArgumentParser(description="Create a LEGEND TRAVELS operator account")
    parser.add_argument("--username", required=True)
    parser.add_argument("--full-name", default="Operator")
    parser.add_argument("--role", choices=["owner", "dispatcher", "viewer"], default="owner")
    args = parser.parse_args()

    password = os.getenv("OPERATOR_PASSWORD")
    if not password:
        password = getpass.getpass(f"Enter password for operator '{args.username}' (min 10 chars): ")
    if len(password) < 10:
        print("Error: Password must be at least 10 characters.", file=sys.stderr)
        sys.exit(1)

    app = create_app()
    with app.app_context():
        existing = AdminUser.query.filter_by(username=args.username.strip()).first()
        if existing:
            existing.password_hash = hash_password(password)
            existing.role = args.role
            existing.full_name = args.full_name
            existing.is_active = True
            db.session.commit()
            print(f"Updated operator '{existing.username}' with role '{existing.role}'.")
        else:
            op = AdminUser(
                username=args.username.strip(),
                password_hash=hash_password(password),
                full_name=args.full_name,
                role=args.role,
                is_active=True,
            )
            db.session.add(op)
            db.session.commit()
            print(f"Created operator '{op.username}' with role '{op.role}'.")


if __name__ == "__main__":
    main()
