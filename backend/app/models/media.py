from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, field_validator

MediaKind = Literal['image', 'video', 'embed']


class MediaItem(BaseModel):
    """One picture, video file or external embed.

    The same shape feeds carousels, galleries, heroes and cards, so video
    support added to the renderer shows up everywhere at once.
    """

    kind: MediaKind = 'image'
    # Relative path under /media for uploads, or the video id for embeds.
    src: str
    # Responsive variants that exist on disk next to `src` (images only).
    widths: list[int] = []
    poster: Optional[str] = None
    provider: Optional[str] = None  # 'youtube' | 'vimeo'
    alt: str = ''
    caption: str = ''
    position: str = 'center'  # object-position for cropped renders

    @field_validator('widths', mode='before')
    @classmethod
    def _sorted_widths(cls, value: Any) -> Any:
        if isinstance(value, list):
            return sorted({int(width) for width in value})
        return value
