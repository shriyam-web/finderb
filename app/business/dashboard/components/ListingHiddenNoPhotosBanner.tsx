'use client';

import { HiOutlinePhoto } from 'react-icons/hi2';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

type ListingHiddenNoPhotosBannerProps = {
  onAddPhotos: () => void;
};

export default function ListingHiddenNoPhotosBanner({
  onAddPhotos,
}: ListingHiddenNoPhotosBannerProps) {
  return (
    <DashboardNoticeCard
      tone="rose"
      icon={<HiOutlinePhoto size={18} />}
      title="Your listing is hidden from the public"
      description="FinderB does not show businesses with zero photos in search or on public profiles. Add at least one photo to make your listing visible again."
      action={
        <button type="button" onClick={onAddPhotos} className={noticePrimaryBtn}>
          Add photos
        </button>
      }
    />
  );
}
