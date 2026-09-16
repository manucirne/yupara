export type Status = 'draft' | 'published';

export type MediaKind = 'image' | 'video' | 'embed';

/** One picture, uploaded video or external embed. Mirrors app/models/media.py. */
export type MediaItem = {
  kind: MediaKind;
  /** Path under /media, or the video id when kind is 'embed'. */
  src: string;
  /** Responsive widths that exist on disk, used to build a srcset. */
  widths: number[];
  poster: string | null;
  provider: 'youtube' | 'vimeo' | null;
  alt: string;
  caption: string;
  /** CSS object-position, so a crop can favour a face or the horizon. */
  position: string;
};

export type Attribute = { key: string; value: string };
export type ChecklistItem = { label: string; checked: boolean };

export type Tour = {
  id: string;
  slug: string;
  route: string;
  title: string;
  category: string;
  description: string;
  media: MediaItem[];
  attributes: Attribute[];
  includes: ChecklistItem[];
  excludes: ChecklistItem[];
  featured: boolean;
  sort_order: number;
  status: Status;
};

export type Lodging = {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  media: MediaItem[];
  attributes: Attribute[];
  amenities: ChecklistItem[];
  sort_order: number;
  status: Status;
};

export type Person = {
  id: string;
  slug: string;
  name: string;
  role: string;
  photo: MediaItem | null;
  bio: string;
  sort_order: number;
  status: Status;
};

export type Gallery = {
  id: string;
  slug: string;
  route: string;
  title: string;
  description: string;
  items: MediaItem[];
  sort_order: number;
  status: Status;
};

export type ContentBlock = { key: string; page: string; label: string; value: string };
export type SiteImage = { key: string; page: string; label: string; media: MediaItem | null };

export type ThemeColors = {
  primary: string;
  secondary: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
};

export type SiteSettings = {
  brand: string;
  theme: { default: ThemeColors; current: ThemeColors; customized: boolean };
  nav_max_items: number;
};

export type NavChild = { label: string; href: string; featured: boolean };
export type NavItem = { label: string; href: string; children: NavChild[]; more_label: string | null };

export type SiteContent = {
  site_settings: SiteSettings;
  tours: Tour[];
  lodgings: Lodging[];
  people: Person[];
  galleries: Gallery[];
  content_blocks: ContentBlock[];
  site_images: SiteImage[];
};

export type CurrentUser = { email: string; must_change_password: boolean };
