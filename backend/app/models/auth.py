from __future__ import annotations

from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: str
    password: str


class LoginResponse(BaseModel):
    """The session itself travels in an HttpOnly cookie, never in the body."""

    email: str
    csrf_token: str
    must_change_password: bool = False


class CurrentUser(BaseModel):
    email: str
    must_change_password: bool = False


class PasswordChange(BaseModel):
    current_password: str
    new_password: str
