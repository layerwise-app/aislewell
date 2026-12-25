import { type Photo as PhotoSpec, type PhotoName, photos, photoWidths } from '~/config/photos';
import { cn } from '~/lib/utils';

type Props = {
  name: PhotoName;
  /** How wide it is shown, for the browser to choose a file. */
  sizes: string;
  className?: string;
  caption?: boolean;
  /** For a picture that is on screen when the page opens. */
  eager?: boolean;
};

export function Photo({ name, sizes, className, caption = true, eager = false }: Props) {
  const photo: PhotoSpec = photos[name];
  const [w, h] = photo.ratio;
  return (
    <figure className={cn('print', className)}>
      <span className='print-frame'>
        <img
          src={`/photos/${name}-1200.webp`}
          srcSet={photoWidths.map((width) => `/photos/${name}-${width}.webp ${width}w`).join(', ')}
          sizes={sizes}
          width={1200}
          height={Math.round((1200 * h) / w)}
          alt={photo.alt}
          loading={eager ? 'eager' : 'lazy'}
          fetchPriority={eager ? 'high' : undefined}
          decoding='async'
        />
      </span>
      {caption && photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
    </figure>
  );
}
