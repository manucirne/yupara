from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field

from app.config import NAV_MAX_ITEMS_DEFAULT
from app.models.content import ContentBlock, Gallery, Lodging, Person, SiteImage, Tour


class ThemeColors(BaseModel):
    primary: str = '#2F5B4F'
    secondary: str = '#DDAE5A'
    background: str = '#F5F1EA'
    surface: str = '#FFFFFF'
    text: str = '#1C1C1C'
    muted: str = '#6B6B6B'


class SiteTheme(BaseModel):
    default: ThemeColors = Field(default_factory=ThemeColors)
    current: ThemeColors = Field(default_factory=ThemeColors)
    customized: bool = False


class SiteSettings(BaseModel):
    brand: str = 'Yuparã'
    theme: SiteTheme = Field(default_factory=SiteTheme)
    # How many children each menu section lists before "Ver todos".
    nav_max_items: int = NAV_MAX_ITEMS_DEFAULT


class ThemeUpdate(BaseModel):
    colors: ThemeColors
    customized: bool = True


class SettingsUpdate(BaseModel):
    brand: Optional[str] = None
    nav_max_items: Optional[int] = None


# --- Aggregated payloads -------------------------------------------------


class SiteContent(BaseModel):
    """Everything the public site needs, in one request.

    The menu is not included: it is derived from this content by
    `frontend/src/site/navigation.ts`, so the admin preview can rebuild it
    from unsaved edits instead of showing a stale server-built menu.
    """

    site_settings: SiteSettings
    tours: list[Tour] = Field(default_factory=list)
    lodgings: list[Lodging] = Field(default_factory=list)
    people: list[Person] = Field(default_factory=list)
    galleries: list[Gallery] = Field(default_factory=list)
    content_blocks: list[ContentBlock] = Field(default_factory=list)
    site_images: list[SiteImage] = Field(default_factory=list)


class AdminOverview(SiteContent):
    """Same shape as the public payload, but including drafts."""
