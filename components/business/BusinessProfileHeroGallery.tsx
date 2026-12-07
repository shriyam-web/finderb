'use client';

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { ChevronLeft, Heart, Images, Play, Share2, X } from 'lucide-react';
import { BUSINESS_IMAGE_FALLBACK } from '@/lib/businessMapping';
import { PhotoLightbox } from '@/components/business/StackedPhotoGallery';
import { parseYoutubeVideoUrl, youtubeEmbedUrl, youtubeThumbnailUrl } from '@/lib/finderbYoutube';

type BusinessProfileHeroGalleryProps = {
  images: string[];
  youtubeUrl?: string | null;
  alt: string;
  saved: boolean;
  onBack: () => void;
  onShare: () => void;
  onSave: () => void;
  menu?: ReactNode;
};

export type BusinessProfileHeroGalleryHandle = {
  openPhoto: (index?: number) => void;
};

type VideoTile = {
  id: string;
  poster: string;
  youtubeId?: string;
  src?: string;
};

const VIDEO_FILE = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;
const STACK_LIMIT = 4;

function splitGallery(images: string[], youtubeUrl?: string | null): { photos: string[]; videos: VideoTile[] } {
  const photos: string[] = [];
  const videos: VideoTile[] = [];
  const seenVideos = new Set<string>();

  const pushVideo = (tile: VideoTile) => {
    if (seenVideos.has(tile.id)) return;
    seenVideos.add(tile.id);
    videos.push(tile);
  };

  for (const url of images) {
    const youtube = parseYoutubeVideoUrl(url);
    if (youtube) {
      pushVideo({
        id: youtube.videoId,
        youtubeId: youtube.videoId,
        poster: youtubeThumbnailUrl(youtube.videoId),
      });
      continue;
    }
    if (VIDEO_FILE.test(url)) {
      pushVideo({ id: url, src: url, poster: '' });
      continue;
    }
    photos.push(url);
  }

  if (youtubeUrl) {
    const youtube = parseYoutubeVideoUrl(youtubeUrl);
    if (youtube) {
      pushVideo({
        id: youtube.videoId,
        youtubeId: youtube.videoId,
        poster: youtubeThumbnailUrl(youtube.videoId),
      });
    }
  }

  return { photos, videos };
}

const BusinessProfileHeroGallery = forwardRef(function BusinessProfileHeroGallery(
  { images, youtubeUrl, alt, saved, onBack, onShare, onSave, menu }: BusinessProfileHeroGalleryProps,
  ref: Ref<BusinessProfileHeroGalleryHandle>
) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState<VideoTile | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const { photos, videos } = useMemo(() => splitGallery(images, youtubeUrl), [images, youtubeUrl]);

  const openAt = (photoIndex: number) => {
    if (!photos.length) return;
    const next = Math.max(0, Math.min(photoIndex, photos.length - 1));
    setLightboxIndex(next);
    setLightboxOpen(true);
  };

  useImperativeHandle(ref, () => ({
    openPhoto: (photoIndex = 0) => openAt(photoIndex),
  }));

  useEffect(() => {
    setIndex(0);
    scrollerRef.current?.scrollTo({ left: 0 });
  }, [photos[0]]);

  useEffect(() => {
    setVideoReady(true);
  }, []);

  useEffect(() => {
    if (photos.length <= 1 || lightboxOpen || activeVideo) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        const next = (prev + 1) % photos.length;
        const node = scrollerRef.current;
        if (node) {
          node.scrollTo({ left: next * node.clientWidth, behavior: 'smooth' });
        }
        return next;
      });
    }, 5000);
    return () => window.clearInterval(timer);
  }, [photos.length, lightboxOpen, activeVideo]);

  const onScroll = () => {
    const node = scrollerRef.current;
    if (!node) return;
    const next = Math.round(node.scrollLeft / Math.max(1, node.clientWidth));
    setIndex(Math.max(0, Math.min(next, photos.length - 1)));
  };

  const extraPhotos = Math.max(0, photos.length - 4);
  const imageStack = photos
    .slice(1)
    .map((src, offset) => ({ kind: 'image' as const, src, photoIndex: offset + 1 }));
  const videoStack = videos.map((video) => ({ kind: 'video' as const, video }));
  const imageSlots = Math.max(1, STACK_LIMIT - videoStack.length);
  const stack = [...videoStack, ...imageStack.slice(0, imageSlots)];
  const showStack = stack.length > 0;

  return (
    <div className="flex h-[min(68vw,22rem)] w-full bg-[#1c1917] sm:h-[20rem] lg:h-[22rem]">
      <div className={`relative h-full min-w-0 overflow-hidden ${showStack ? 'w-[80%]' : 'w-full'}`}>
        {photos.length ? (
          <div
            ref={scrollerRef}
            onScroll={onScroll}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scrollbar-hide"
          >
            {photos.map((src, photoIndex) => (
              <button
                key={`${src}-${photoIndex}`}
                type="button"
                onClick={() => openAt(photoIndex)}
                className="relative h-full min-w-full shrink-0 basis-full snap-center"
                aria-label={`View photo ${photoIndex + 1}`}
              >
                <Image
                  src={src || BUSINESS_IMAGE_FALLBACK}
                  alt={`${alt} photo ${photoIndex + 1}`}
                  fill
                  className="object-cover"
                  priority={photoIndex === 0}
                  sizes="80vw"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-[#215481] via-[#153551] to-[#0c0a09]" />
        )}

        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-black/35 to-transparent"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-1/2 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
          aria-hidden
        />

        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-3.5 pt-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0c0a09] shadow-sm"
            aria-label="Go back"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSave}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0c0a09] shadow-sm"
              aria-label={saved ? 'Remove from favourites' : 'Save to favourites'}
            >
              <Heart size={17} className={saved ? 'fill-rose-600 text-rose-600' : ''} />
            </button>
            <button
              type="button"
              onClick={onShare}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0c0a09] shadow-sm"
              aria-label="Share"
            >
              <Share2 size={17} />
            </button>
            {menu}
          </div>
        </div>

        {photos.length > 1 ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-5 z-10 flex justify-center gap-1.5">
            {photos.map((src, photoIndex) => (
              <span
                key={`${src}-dot`}
                className={`h-1.5 rounded-full ${
                  photoIndex === index ? 'w-4 bg-white' : 'w-1.5 bg-white/45'
                }`}
              />
            ))}
          </div>
        ) : null}

        {photos.length > 0 ? (
          <div className="pointer-events-none absolute bottom-[18px] right-3.5 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1.5 text-[11px] font-semibold text-white">
            <Images size={12} />
            {index + 1}/{photos.length}
          </div>
        ) : null}
      </div>

      {showStack ? (
        <div className="flex h-full w-[20%] min-w-0 flex-col">
          {stack.map((item, stackIndex) => {
            const isLastImage = item.kind === 'image' && stackIndex === stack.length - 1 && extraPhotos > 0;
            if (item.kind === 'video') {
              return (
                <button
                  key={item.video.id}
                  type="button"
                  onClick={() => setActiveVideo(item.video)}
                  className="relative min-h-0 flex-1 overflow-hidden bg-[#292524]"
                  aria-label="Play video"
                >
                  {item.video.poster ? (
                    <img src={item.video.poster} alt="" className="h-full w-full object-cover" />
                  ) : item.video.src ? (
                    <video src={item.video.src} className="h-full w-full object-cover" muted playsInline />
                  ) : null}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#0c0a09]">
                      <Play size={14} className="ml-0.5 fill-current" />
                    </span>
                  </span>
                </button>
              );
            }
            return (
              <button
                key={`${item.src}-${item.photoIndex}`}
                type="button"
                onClick={() => openAt(item.photoIndex)}
                className="relative min-h-0 flex-1 overflow-hidden"
                aria-label={`View photo ${item.photoIndex + 1}`}
              >
                <Image
                  src={item.src || BUSINESS_IMAGE_FALLBACK}
                  alt={`${alt} photo ${item.photoIndex + 1}`}
                  fill
                  className="object-cover"
                  sizes="20vw"
                />
                {isLastImage ? (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-lg font-semibold text-white">
                    +{extraPhotos}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      {lightboxOpen && photos.length > 0 ? (
        <PhotoLightbox
          images={photos}
          alt={alt}
          startIndex={lightboxIndex}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setLightboxIndex}
        />
      ) : null}

      {videoReady && activeVideo
        ? createPortal(
            <div
              className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/90 p-4"
              role="dialog"
              aria-modal="true"
              aria-label="Video"
              onClick={() => setActiveVideo(null)}
            >
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white"
                aria-label="Close video"
              >
                <X size={20} />
              </button>
              <div className="relative aspect-video w-full max-w-4xl" onClick={(event) => event.stopPropagation()}>
                {activeVideo.youtubeId ? (
                  <iframe
                    src={youtubeEmbedUrl(activeVideo.youtubeId)}
                    title={`${alt} video`}
                    className="h-full w-full"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                ) : activeVideo.src ? (
                  <video src={activeVideo.src} className="h-full w-full" controls autoPlay playsInline />
                ) : null}
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
});

export default BusinessProfileHeroGallery;
