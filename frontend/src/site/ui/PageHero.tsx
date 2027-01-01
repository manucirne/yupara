import type { ReactNode } from 'react';
import type { MediaItem } from '../../api';
import { backgroundImage } from '../media';

export function PageHero({
  kicker,
  title,
  children,
  image,
}: {
  kicker: string;
  title: ReactNode;
  children?: ReactNode;
  image?: MediaItem | null;
}) {
  const background = backgroundImage(image);
  return (
    <section
      className="page-hero"
      style={
        background
          ? {
              backgroundImage: `linear-gradient(90deg, rgba(15,55,44,.9), rgba(15,55,44,.45)), ${background}`,
              backgroundPosition: `center, ${image?.position ?? 'center'}`,
            }
          : undefined
      }
    >
      <div className="page-hero-inner">
        <p className="eyebrow">{kicker}</p>
        <h1>{title}</h1>
        {children && <p>{children}</p>}
      </div>
    </section>
  );
}
