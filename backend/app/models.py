from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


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


class ChecklistItem(BaseModel):
    label: str
    checked: bool = True


class Attribute(BaseModel):
    key: str
    value: str


class Product(BaseModel):
    id: str
    slug: str
    route: str
    title: str
    category: str
    description: str
    images: list[str] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    includes: list[ChecklistItem] = Field(default_factory=list)
    excludes: list[ChecklistItem] = Field(default_factory=list)
    featured: bool = False
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'published'


class Person(BaseModel):
    id: str
    name: str
    role: str
    photo: str
    photo_position: str = 'center'
    bio: str
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'published'


class Lodging(BaseModel):
    id: str
    slug: str
    route: str
    title: str
    description: str
    images: list[str] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    amenities: list[ChecklistItem] = Field(default_factory=list)
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'published'


class PageContentSection(BaseModel):
    id: str
    type: str
    title: Optional[str] = None
    subtitle: Optional[str] = None
    items: list[str] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    checklist: list[ChecklistItem] = Field(default_factory=list)


class Page(BaseModel):
    id: str
    slug: str
    route: str
    title: str
    template: Literal['home', 'about', 'products', 'product-detail', 'lodging', 'contact']
    status: Literal['draft', 'published'] = 'published'
    sections: list[PageContentSection] = Field(default_factory=list)


class ContentBlock(BaseModel):
    key: str
    page: str
    label: str
    value: str


class ContentBlockInput(BaseModel):
    value: str


class SiteImage(BaseModel):
    key: str
    page: str
    label: str
    value: str
    position: str = 'center'


class SiteImageInput(BaseModel):
    value: str
    position: str = 'center'


class AdminOverview(BaseModel):
    site_settings: SiteSettings
    pages: list[Page]
    products: list[Product]
    people: list[Person]
    lodgings: list[Lodging]
    content_blocks: list[ContentBlock] = Field(default_factory=list)
    site_images: list[SiteImage] = Field(default_factory=list)


class ProductInput(BaseModel):
    slug: str
    route: str
    title: str
    category: str
    description: str
    images: list[str] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    includes: list[ChecklistItem] = Field(default_factory=list)
    excludes: list[ChecklistItem] = Field(default_factory=list)
    featured: bool = False
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'draft'


class PersonInput(BaseModel):
    name: str
    role: str
    photo: str
    photo_position: str = 'center'
    bio: str
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'draft'


class LodgingInput(BaseModel):
    slug: str
    route: str
    title: str
    description: str
    images: list[str] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    amenities: list[ChecklistItem] = Field(default_factory=list)
    sort_order: int = 1
    status: Literal['draft', 'published'] = 'draft'


class PageInput(BaseModel):
    slug: str
    route: str
    title: str
    template: Literal['home', 'about', 'products', 'product-detail', 'lodging', 'contact']
    status: Literal['draft', 'published'] = 'draft'
    sections: list[PageContentSection] = Field(default_factory=list)


class ThemeUpdate(BaseModel):
    colors: ThemeColors
    customized: bool = True


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = 'bearer'
