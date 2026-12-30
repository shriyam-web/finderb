const CONFETTI = [
  { left: '4%', delay: '0s', duration: '9.5s', drift: '18px', color: '#c9a227', w: 5, h: 9, rotate: '18deg' },
  { left: '9%', delay: '1.4s', duration: '11s', drift: '-14px', color: '#b4536a', w: 4, h: 8, rotate: '-24deg' },
  { left: '14%', delay: '0.6s', duration: '8.8s', drift: '22px', color: '#3d5a80', w: 6, h: 10, rotate: '32deg' },
  { left: '19%', delay: '2.1s', duration: '10.4s', drift: '-20px', color: '#d4a017', w: 4, h: 7, rotate: '12deg' },
  { left: '24%', delay: '3.2s', duration: '9.2s', drift: '16px', color: '#9f1239', w: 5, h: 9, rotate: '-16deg' },
  { left: '29%', delay: '0.9s', duration: '12s', drift: '-12px', color: '#1d4e89', w: 4, h: 8, rotate: '28deg' },
  { left: '34%', delay: '2.6s', duration: '8.6s', drift: '24px', color: '#c9a227', w: 5, h: 10, rotate: '-30deg' },
  { left: '39%', delay: '1.1s', duration: '10.8s', drift: '-18px', color: '#b4536a', w: 4, h: 7, rotate: '20deg' },
  { left: '44%', delay: '3.8s', duration: '9.8s', drift: '14px', color: '#3d5a80', w: 6, h: 9, rotate: '-12deg' },
  { left: '49%', delay: '0.3s', duration: '11.4s', drift: '-22px', color: '#d4a017', w: 4, h: 8, rotate: '36deg' },
  { left: '54%', delay: '2.4s', duration: '8.4s', drift: '20px', color: '#9f1239', w: 5, h: 9, rotate: '-22deg' },
  { left: '59%', delay: '1.7s', duration: '10.2s', drift: '-16px', color: '#1d4e89', w: 4, h: 7, rotate: '14deg' },
  { left: '64%', delay: '4.1s', duration: '9.6s', drift: '12px', color: '#c9a227', w: 5, h: 10, rotate: '-28deg' },
  { left: '69%', delay: '0.8s', duration: '11.6s', drift: '-24px', color: '#b4536a', w: 4, h: 8, rotate: '26deg' },
  { left: '74%', delay: '2.9s', duration: '8.9s', drift: '18px', color: '#3d5a80', w: 6, h: 9, rotate: '-18deg' },
  { left: '79%', delay: '1.3s', duration: '10.6s', drift: '-10px', color: '#d4a017', w: 4, h: 7, rotate: '22deg' },
  { left: '84%', delay: '3.5s', duration: '9.1s', drift: '15px', color: '#9f1239', w: 5, h: 9, rotate: '-34deg' },
  { left: '89%', delay: '0.5s', duration: '12.2s', drift: '-19px', color: '#1d4e89', w: 4, h: 8, rotate: '16deg' },
  { left: '94%', delay: '2.2s', duration: '9.4s', drift: '11px', color: '#c9a227', w: 5, h: 10, rotate: '-20deg' },
  { left: '7%', delay: '4.6s', duration: '10.1s', drift: '21px', color: '#3d5a80', w: 4, h: 8, rotate: '30deg' },
  { left: '47%', delay: '5.1s', duration: '11.8s', drift: '-13px', color: '#b4536a', w: 5, h: 9, rotate: '-14deg' },
  { left: '72%', delay: '4.8s', duration: '8.7s', drift: '17px', color: '#d4a017', w: 4, h: 7, rotate: '24deg' },
  { left: '16%', delay: '5.4s', duration: '9.3s', drift: '-18px', color: '#7c3aed', w: 5, h: 8, rotate: '-26deg' },
  { left: '37%', delay: '5.8s', duration: '10.7s', drift: '19px', color: '#0f766e', w: 4, h: 9, rotate: '18deg' },
  { left: '62%', delay: '6.1s', duration: '8.5s', drift: '-15px', color: '#db2777', w: 5, h: 8, rotate: '-20deg' },
  { left: '86%', delay: '5.6s', duration: '11.1s', drift: '13px', color: '#f59e0b', w: 4, h: 8, rotate: '28deg' },
] as const;

export default function NewYearHeroDecor() {
  return (
    <div className="ny-hero-decor pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="ny-hero-aurora" />
      <div className="ny-hero-wash" />
      {CONFETTI.map((piece) => (
        <span
          key={`${piece.left}-${piece.delay}`}
          className="ny-confetti"
          style={{
            left: piece.left,
            width: piece.w,
            height: piece.h,
            background: piece.color,
            animationDelay: piece.delay,
            animationDuration: piece.duration,
            ['--ny-drift' as string]: piece.drift,
            ['--ny-rotate' as string]: piece.rotate,
          }}
        />
      ))}
    </div>
  );
}
