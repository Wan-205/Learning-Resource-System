
import bcrypt

passwords = {
    "admin": "Admin@123456",
    "nguyenvana": "User@123456",
    "tranthib": "User@123456"
}

for username, password in passwords.items():
    hashed = bcrypt.hashpw(
        password.encode("utf-8"),
        bcrypt.gensalt()
    )

    print(username, hashed.decode("utf-8"))
