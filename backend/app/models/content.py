from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field, computed_field

from app.models.media import MediaItem

Status = Literal['draft', 'published']


class ChecklistItem(BaseModel):
    label: str
    checked: bool = True


class Attribute(BaseModel):
    key: str
    value: str


# --- Tours (the "passeios" of the site) ---------------------------------


class TourInput(BaseModel):
    slug: str = ''
    title: str
    category: str = ''
    description: str = ''
    media: list[MediaItem] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    includes: list[ChecklistItem] = Field(default_factory=list)
    excludes: list[ChecklistItem] = Field(default_factory=list)
    featured: bool = False
    sort_order: int = 1
    status: Status = 'draft'


class Tour(TourInput):
    id: str

    @computed_field  # type: ignore[prop-decorator]
    @property
    def route(self) -> str:
        return f'/passeios/{self.slug}'


# --- Lodgings -----------------------------------------------------------


class LodgingInput(BaseModel):
    slug: str = ''
    title: str
    description: str = ''
    media: list[MediaItem] = Field(default_factory=list)
    attributes: list[Attribute] = Field(default_factory=list)
    amenities: list[ChecklistItem] = Field(default_factory=list)
    sort_order: int = 1
    status: Status = 'draft'


class Lodging(LodgingInput):
    id: str

    @computed_field  # type: ignore[prop-decorator]
    @property
    def route(self) -> str:
        return f'/hospedagens/{self.slug}'


# --- People -------------------------------------------------------------


class PersonInput(BaseModel):
    slug: str = ''
    name: str
    role: str = ''
    photo: Optional[MediaItem] = None
    bio: str = ''
    sort_order: int = 1
    status: Status = 'draft'


class Person(PersonInput):
    id: str


# --- Galleries ----------------------------------------------------------


class GalleryInput(BaseModel):
    slug: str = ''
    title: str
    description: str = ''
    items: list[MediaItem] = Field(default_factory=list)
    sort_order: int = 1
    status: Status = 'draft'


class Gallery(GalleryInput):
    id: str

    @computed_field  # type: ignore[prop-decorator]
    @property
    def route(self) -> str:
        return f'/galeria/{self.slug}'


# --- Free-form text and single images -----------------------------------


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
    media: Optional[MediaItem] = None


class SiteImageInput(BaseModel):
    media: Optional[MediaItem] = None
