from getpass import getpass

from .core.security import hash_password
from .database import Base, SessionLocal, engine
from .models import User, UserRole


def main():
    Base.metadata.create_all(bind=engine)
    username = input("Username: ").strip()
    email = input("Email: ").strip()
    full_name = input("Full name: ").strip()
    password = getpass("Password (min 8 characters): ")
    if len(password) < 8:
        raise SystemExit("Password must be at least 8 characters")
    if not username or not email or not full_name:
        raise SystemExit("Username, email, and full name are required")

    with SessionLocal() as db:
        if db.query(User).filter((User.username == username) | (User.email == email)).first():
            raise SystemExit("Username or email already exists")
        db.add(
            User(
                church_id=None,
                username=username,
                email=email,
                full_name=full_name,
                hashed_password=hash_password(password),
                role=UserRole.SYSTEM_ADMIN,
            )
        )
        db.commit()
    print("System administrator created.")


if __name__ == "__main__":
    main()
