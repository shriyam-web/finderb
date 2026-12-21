import Image from 'next/image';

export default function PromoteHeroArt() {
  return (
    <div className="pricing-promote-art" aria-hidden>
      <Image
        src="/pricing/advertising-growth-illustration.png"
        alt=""
        width={1536}
        height={1024}
        className="pricing-promote-illustration"
        priority
      />
    </div>
  );
}
