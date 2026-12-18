'use client';

import { HiOutlinePhoto } from 'react-icons/hi2';
import DashboardNoticeCard, { noticePrimaryBtn } from './DashboardNoticeCard';

const PHOTO_GOAL = 5;

export default function MorePhotosBanner({
  photoCount,
  onAddPhotos,
}: {
  photoCount: number;
  onAddPhotos: () => void;
}) {
  const left = Math.max(0, PHOTO_GOAL - photoCount);

  return (
    <DashboardNoticeCard
      tone="blue"
      icon={<HiOutlinePhoto size={18} />}
      title={left === 1 ? 'Add 1 more photo' : `Add ${left} more photos`}
      description={`You have ${photoCount} of ${PHOTO_GOAL}. A full set helps people trust the shop before they call.`}
      action={
        <button type="button" onClick={onAddPhotos} className={noticePrimaryBtn}>
          Add photos
        </button>
      }
    />
  );
}
