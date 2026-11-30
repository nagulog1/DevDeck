import type { ReactNode } from 'react';

// Grey placeholders shaped like the content that is on its way. The shimmer only runs when
// the visitor has not asked for reduced motion; otherwise the blocks stay still.
const Bone = ({ w = '100%', h = 14, round = false, className = '' }: { w?: number | string; h?: number | string; round?: boolean; className?: string }) => (
  <span className={`sk${round ? ' sk-round' : ''} ${className}`} style={{ width: w, height: h }} />
);

function Loading({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={className} role="status" aria-busy="true">
      <span className="sr-only">Loading</span>
      <div aria-hidden="true" style={{ display: 'contents' }}>{children}</div>
    </div>
  );
}

export function CardSkeleton() {
  return (
    <Loading className="ticket sk-card">
      <div className="ticket-main">
        <div className="ticket-top"><Bone w={110} h={12} /><Bone w={90} h={12} /></div>
        <div className="ticket-id"><Bone w="62%" h="clamp(56px, 8vw, 110px)" /><Bone w="40%" h={16} /><Bone w="70%" h={18} /></div>
        <div className="ticket-stats">
          {[0, 1, 2].map((i) => (
            <div className="stat" key={i}><Bone w="60%" h={64} /><Bone w="70%" h={11} /><Bone w="45%" h={11} /></div>
          ))}
        </div>
      </div>
      <div className="perforation" />
      <div className="ticket-stub"><Bone w={96} h={96} round /><Bone w={128} h={128} /><div className="sk-stack"><Bone w={120} h={11} /><Bone w={180} h={13} /></div></div>
    </Loading>
  );
}

export function PortfolioSkeleton() {
  return (
    <Loading className="sk-portfolio">
      <div className="pfx-head"><Bone w={120} h={120} round /><div className="sk-stack" style={{ flex: 1 }}><Bone w="70%" h={72} /><Bone w="45%" h={20} /></div></div>
      <div className="sk-stack" style={{ marginTop: 48 }}><Bone h={96} className="sk-soft" /></div>
      {[0, 1, 2].map((i) => (
        <div className="pf-row sk-row" key={i}><Bone w={120} h={11} /><div className="sk-stack"><Bone w="60%" h={24} /><Bone w="90%" h={13} /><Bone w="75%" h={13} /></div></div>
      ))}
    </Loading>
  );
}

export function ExploreSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Loading className="explore-grid">
      {Array.from({ length: count }, (_, i) => (
        <div className="explore-card sk-explore" key={i}>
          <Bone w={40} h={40} round />
          <div className="sk-stack" style={{ flex: 1 }}><Bone w="60%" h={18} /><Bone w="40%" h={12} /><Bone w="80%" h={12} /></div>
        </div>
      ))}
    </Loading>
  );
}
