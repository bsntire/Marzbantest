import pyotp

def generate_2fa_secret():
    return pyotp.random_base32()

def get_totp_uri(secret: str, email: str):
    return pyotp.TOTP(secret).provisioning_uri(
        name=email,
        issuer_name="Marzban"
    )

def verify_2fa_code(secret: str, code: str):
    return pyotp.TOTP(secret).verify(code, valid_window=1)