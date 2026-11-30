import { memo, useEffect, useRef, useState } from 'react';
import TierMark from '../ui/TierMark';
import { getCreatorTier, formatNumber, formatFollowers, formatEloScore } from '../../utils/tierCalculator';
import { getCreatorTierMeta, formatTierDivision } from '../../design/tiers';
import { proxyThumbnailUrl } from '../../utils/imageUtils';
import { introVariant } from '../../utils/profileIntro';
import { playIntro, INTRO_MS, medalSparks, medalSheens } from './introMotion';
import './ProfileIntro.css';

const MEDAL_WORD = { gold: 'GOLD', silver: 'SILVER', bronze: 'BRONZE' };
const SPARK_SPOTS = [[16, 6, 1], [80, 18, 0.7], [6, 50, 0.6], [74, 60, 0.85], [44, -4, 0.55]];
const pad2 = n => String(n).padStart(2, '0');

function Avatar({ imageUrl, nickname }) {
  const [failed, setFailed] = useState(false);
  const src = imageUrl && !failed ? proxyThumbnailUrl(imageUrl, 160) : null;
  return (
    <span className="pi-avatar" aria-hidden="true">
      {src ? <img src={src} alt="" onError={() => setFailed(true)} /> : [...(nickname || '?')][0]}
    </span>
  );
}

/* 엔진이 숫자와 글자를 직접 바꾸므로 부모가 다시 그려도 이 부분은 다시 그리지 않는다. */
const IntroBody = memo(function IntroBody({ variant, rank, nickname, handle, imageUrl, conversations, followers, elo }) {
  const tier = getCreatorTier(elo);
  const meta = getCreatorTierMeta(tier.key);
  const tierLabel = formatTierDivision(meta, tier.subdivision);
  const stats = [['대화', formatNumber(conversations)], ['팔로워', formatFollowers(followers)], ['ELO', formatEloScore(elo)]];

  if (variant === 'decode') {
    return (
      <div className="pi-panel pi-decode">
        <div className="pi-frame" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="pi-row"><span className="pi-k">CREATOR RANK / {tierLabel}</span><div className="pi-line" /></div>
        <div className="pi-crank" data-scramble={pad2(rank)}>{pad2(rank)}</div>
        <div className="pi-row">
          <span className="pi-k">PLAYER</span>
          <div className="pi-who">
            <Avatar imageUrl={imageUrl} nickname={nickname} />
            <div className="pi-who-text">
              <div className="pi-cname" data-scramble={nickname}>{nickname}</div>
              <div className="pi-chandle" data-scramble={`@${handle}`}>@{handle}</div>
            </div>
          </div>
        </div>
        <div className="pi-grid">
          <div><span className="pi-k">CONVERSATIONS</span><div className="pi-val" data-scramble={stats[0][1]}>{stats[0][1]}</div></div>
          <div><span className="pi-k">FOLLOWERS</span><div className="pi-val" data-scramble={stats[1][1]}>{stats[1][1]}</div></div>
          <div className="pi-wide"><span className="pi-k">ELO</span><div className="pi-val" data-scramble={stats[2][1]}>{stats[2][1]}</div></div>
        </div>
      </div>
    );
  }

  const medal = MEDAL_WORD[variant];
  return (
    <div className={`pi-panel pi-a ${medal ? 'pi-medal' : 'pi-orange'}`}>
      {medal && <div className="pi-aura" aria-hidden="true"><i className="b1" /><i className="b2" /><i className="b3" /></div>}
      <div className="pi-top">
        <div><span>CREATOR RANK</span><small>{medal || tierLabel}</small></div>
        <span className="pi-pos">#{rank}</span>
      </div>
      <div className="pi-rankrow">
        <div className="pi-rank" data-odo={pad2(rank)} aria-hidden="true">{pad2(rank)}</div>
        {medal && (
          <div className="pi-tier">
            <span className="pi-halo" />
            <TierMark tier={tier.key} division={tier.subdivision} size={56} />
            <span className="pi-tier-label" style={{ color: `var(${meta.cssVar})` }}>{tierLabel}</span>
            {SPARK_SPOTS.slice(0, medalSparks(variant)).map(([x, y, k]) => <span key={`${x}-${y}`} className="pi-spark" data-k={k} style={{ left: `${x}%`, top: `${y}%` }} />)}
          </div>
        )}
      </div>
      <div className="pi-who">
        <Avatar imageUrl={imageUrl} nickname={nickname} />
        <div className="pi-who-text">
          <span className="pi-mask"><span className="pi-name">{nickname}</span></span>
          <span className="pi-mask"><span className="pi-handle">@{handle}</span></span>
        </div>
      </div>
      <div className="pi-stats">
        {stats.map(([label, value]) => (
          <div key={label} className="pi-stat"><span className="pi-lab">{label}</span><span className="pi-val" data-odo={value}>{value}</span></div>
        ))}
      </div>
      {Array.from({ length: medalSheens(variant) }, (_, i) => <span key={i} className="pi-sheen" aria-hidden="true" />)}
    </div>
  );
});

/**
 * 상위 100위 제작자의 프로필 입장 모션. 1~3위 금은동, 4~10위 주황, 그 아래는 decode 다.
 * @param {{
 *   rank: number,
 *   creator: { nickname: string, handle: string, imageUrl?: string, conversations: number, followers: number, elo: number },
 *   ready?: boolean,
 *   showProgress?: boolean,
 *   skippable?: boolean,
 *   onDone?: () => void,
 *   controllerRef?: { current: any },
 * }} props
 */
export default function ProfileIntro({ rank, creator, ready = true, showProgress = true, skippable = true, onDone, controllerRef }) {
  const variant = introVariant(rank);
  const root = useRef(null);
  const controller = useRef(null);
  const doneRef = useRef(onDone);
  const [done, setDone] = useState(false);

  useEffect(() => { doneRef.current = onDone; }, [onDone]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctl = playIntro(root.current, variant, { reduced });
    controller.current = ctl;
    if (controllerRef) controllerRef.current = ctl;
    const timer = setTimeout(() => { setDone(true); doneRef.current?.(); }, reduced ? 0 : INTRO_MS[variant]);
    return () => { clearTimeout(timer); ctl.cancel(); };
  }, [variant, controllerRef]);

  const skip = () => {
    if (!skippable || done) return;
    controller.current?.finish();
    setDone(true);
    doneRef.current?.();
  };

  const label = `${rank}위 ${creator.nickname}, 대화 ${formatNumber(creator.conversations)}, 팔로워 ${formatFollowers(creator.followers)}`;
  return (
    <div
      ref={root}
      className="pi"
      data-variant={variant}
      role={skippable ? 'button' : 'img'}
      tabIndex={skippable ? 0 : undefined}
      aria-label={skippable ? `${label}. 누르면 건너뛴다` : label}
      onClick={skip}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); skip(); } }}
    >
      <IntroBody variant={variant} rank={rank} nickname={creator.nickname} handle={creator.handle} imageUrl={creator.imageUrl}
        conversations={creator.conversations} followers={creator.followers} elo={creator.elo} />
      {showProgress && (
        <div className="pi-load" aria-live="polite">
          <span>{done && ready ? '준비 완료' : '프로필 불러오는 중'}</span>
          <i className="pi-bar"><b /></i>
        </div>
      )}
    </div>
  );
}
