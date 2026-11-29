import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Database, Hash, History, Bell, Globe, Menu as MenuIcon, Megaphone, Download,
} from 'lucide-react';
import { useServerStatus } from '../hooks/useServerStatus';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useHomeEntryState, useHomeScrollRestoration } from '../hooks/useHomeEntryState';
import { useRankingData } from '../hooks/useRankingData';
import { useCreatorRankings } from '../hooks/useCreatorRankings';
import { triggerInstall } from '../lib/pwaInstall';
import ChangelogModal from '../components/ChangelogModal';
import DataCollectionModal from '../components/DataCollectionModal';
import SearchWarningModal from '../components/SearchWarningModal';
import ServerAlertCard from '../components/ServerAlertCard';
import SearchPill from '../components/SearchPill';
import ThemeToggle from '../components/ui/ThemeToggle';
import Logo from '../components/ui/Logo';
import LiveTicker from '../components/home/LiveTicker';
import GrowthRanking from '../components/home/GrowthRanking';
import Modal from '../components/ui/Modal';
import TagTrendCards from '../components/home/TagTrendCards';
import MainHall from '../components/home/MainHall';
import PlotRankingList from '../components/home/PlotRankingList';
import CreatorRankingList from '../components/home/CreatorRankingList';
import MonthlyHallOfFame from '../components/home/MonthlyHallOfFame';
import FavoritesPanel from '../components/home/FavoritesPanel';

// 탭 번호는 홈 진입 상태로 저장되므로 순서를 바꾸면 저장된 탭이 다른 화면을 가리킨다.
const TABS = [
  { label: '메인', nav: 'HOME', short: 'HOME', intro: '' },
  { label: 'TOP 100', nav: 'TOP 100', short: 'TOP100', intro: '지금 주목받는 캐릭터와 순위 변화를 살펴봐요.' },
  { label: '제작자 랭킹', nav: 'CREATORS', short: 'RANK', intro: '제작자의 공개 지표와 ELO를 함께 읽어요.' },
  { label: '성장세', nav: 'GROWTH', short: 'GROWTH', intro: '최근 대화가 가장 많이 늘어난 제작자예요.' },
  { label: '인기 태그', nav: 'TAGS', intro: '어떤 이야기가 사랑받고 있는지 살펴봐요.' },
  { label: '즐겨찾기', nav: 'MY', short: 'MY', intro: '관심 있는 제작자의 다음 기록을 이어서 봐요.' },
  { label: '오픈월드', nav: 'WORLD', href: '/world' },
];
const MOBILE_TABS = TABS.map((tab, index) => ({ ...tab, index })).filter(tab => tab.short);

const SERVER_DOT = {
  ok: 'var(--up)', warning: 'var(--warn)', checking: 'var(--fg-3)', error: 'var(--down)',
};
const SERVER_LABEL = {
  ok: '제타 서버 정상', warning: '제타 서버 불안정', checking: '제타 서버 확인 중', error: '제타 서버 이상',
};

// titlePrimary 가 공백 문자뿐인 배너가 섞여 오는 경우가 있다(서버 데이터 이슈) -
// 그대로 렌더하면 목록 위에 빈 줄만 차지하는 항목이 생기므로 trim 해서 걸러낸다.
function hasBannerTitle(b) {
  return typeof b.titlePrimary === 'string' && b.titlePrimary.trim().length > 0;
}

// 공지 배너 - AnnouncementTicker 와 동일 소스(세션 캐시 공유)
function useBanners() {
  const [banners, setBanners] = useState([]);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const cached = sessionStorage.getItem('zeta_banners_v1');
        if (cached) {
          const { data, ts } = JSON.parse(cached);
          if (Date.now() - ts < 3600000 && Array.isArray(data)) {
            if (alive) setBanners(data.filter(hasBannerTitle));
            return;
          }
        }
        const res = await fetch('/api/zeta/banners');
        if (!res.ok) return;
        const json = await res.json();
        const list = json.banners || [];
        try { sessionStorage.setItem('zeta_banners_v1', JSON.stringify({ data: list, ts: Date.now() })); } catch { /* noop */ }
        if (alive) setBanners(list.filter(hasBannerTitle));
      } catch { /* noop */ }
    })();
    return () => { alive = false; };
  }, []);
  return banners;
}

function bannerUrl(banner) {
  if (!banner.clickAction) return null;
  if (banner.clickAction.type === 'externalLink') return banner.clickAction.url;
  if (banner.clickAction.href) {
    const raw = banner.clickAction.href;
    const local = raw.startsWith('/ko') ? raw : `/ko${raw}`;
    return `https://zeta-ai.io${local}`;
  }
  return null;
}

function Popover({ open, onClose, align = 'right', children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onEsc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onEsc); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div
      ref={ref}
      className={`absolute top-full mt-2 z-50 ${align === 'right' ? 'right-0' : 'left-0'} w-72 overflow-hidden`}
      style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--radius-m)', boxShadow: 'var(--shadow-overlay)' }}
    >
      {children}
    </div>
  );
}

function MenuRow(props) {
  const { Icon, label, tag, onClick } = props;
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left"
    >
      <Icon size={15} strokeWidth={2} className="shrink-0" style={{ color: 'var(--fg-3)' }} />
      <span className="t-ui">{label}</span>
      {tag && (
        <span className="ml-auto t-label px-1.5 h-4 flex items-center" style={{ background: 'var(--accent-soft)', color: 'var(--accent-ink)', borderRadius: 'var(--radius-s)' }}>
          {tag}
        </span>
      )}
    </button>
  );
}

function BellList({ banners, onNavigate }) {
  if (banners.length === 0) {
    return <div className="px-3.5 py-6 text-center t-small" style={{ color: 'var(--fg-3)' }}>새 공지가 없어요.</div>;
  }
  return (
    <div className="max-h-80 overflow-y-auto py-1">
      {banners.map((b, i) => {
        const url = bannerUrl(b);
        const inner = (
          <div className="px-3.5 py-2.5">
            <div className="t-small" style={{ color: 'var(--fg)' }}>{b.titlePrimary}</div>
            {b.titleSecondary && <div className="t-small mt-0.5" style={{ color: 'var(--fg-3)' }}>{b.titleSecondary}</div>}
          </div>
        );
        return url ? (
          <a key={i} href={url} target="_blank" rel="noopener noreferrer" onClick={onNavigate}>{inner}</a>
        ) : <div key={i}>{inner}</div>;
      })}
    </div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const pendingSearch = useRef(null);
  const { status: serverStatus, message: serverMessage } = useServerStatus();
  const [showChangelogModal, setShowChangelogModal] = useState(false);
  const [showDataModal, setShowDataModal] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [hasAgreedToWarning, setHasAgreedToWarning] = useState(
    () => localStorage.getItem('ego-bloom-warning-agreed') === 'true',
  );
  const [activeTab, setActiveTab] = useHomeEntryState('tab', 0);
  useHomeScrollRestoration();
  const [focusTag, setFocusTag] = useState(null);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { canInstall: canInstallApp, installed: isInstalled } = usePwaInstall();
  const { data: rankingData, error: rankingError } = useRankingData();
  const { data: creatorData } = useCreatorRankings();
  const banners = useBanners();

  const handleInstallApp = async () => {
    setMenuOpen(false);
    const success = await triggerInstall();
    if (!success && !canInstallApp) {
      alert('이 브라우저에서는 바로 설치를 지원하지 않아요.\n\nSafari의 경우: 하단 [공유] 버튼 -> [홈 화면에 추가]\nChrome(모바일)의 경우: 우상단 메뉴 -> [앱 설치] 또는 [홈 화면에 추가]를 눌러주세요.');
    }
  };

  // 인기 태그 카드 클릭 -> 메인 탭의 해당 태그 레일로 점프
  const handleTagJump = (familyKey) => {
    setFocusTag(familyKey);
    setActiveTab(0);
  };

  const openWarningModal = search => {
    pendingSearch.current = search;
    setShowWarningModal(true);
  };

  const closeWarningModal = () => {
    const agreed = localStorage.getItem('ego-bloom-warning-agreed') === 'true';
    setHasAgreedToWarning(agreed);
    setShowWarningModal(false);
    if (agreed) pendingSearch.current?.();
    pendingSearch.current = null;
  };

  return (
    <div className="min-h-dvh flex flex-col">
      {(serverStatus === 'warning' || serverStatus === 'error') && (
        <ServerAlertCard status={serverStatus} message={serverMessage} />
      )}

      {/* ===== LIVE 띠와 헤더: 함께 sticky ===== */}
      <div className="sticky z-30" style={{ top: 'var(--pwa-banner-h, 0px)' }}>
        <LiveTicker rankingData={rankingData} creatorRankings={creatorData?.rankings} />
        <header className="home-header h-14 sm:h-16" style={{ background: 'var(--bg)', borderBottom: '1px solid var(--line)' }}>
          <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-10 flex items-stretch gap-8">
            <span className="flex items-center"><Logo onClick={() => { setActiveTab(0); navigate('/'); }} /></span>

            <nav className="bc-nav hidden lg:flex" aria-label="메인 내비게이션">
              {TABS.map((tab, i) => (
                <button key={tab.nav} type="button" aria-current={activeTab === i && !tab.href ? 'page' : undefined}
                  onClick={() => tab.href ? navigate(tab.href) : setActiveTab(i)}>{tab.nav}</button>
              ))}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              {/* 공지 벨 - 데스크톱 전용, 모바일은 메뉴 시트에 접힌다 */}
              <div className="hidden sm:block relative">
                <button type="button" className="eb-btn-icon relative" onClick={() => setBellOpen((v) => !v)} aria-label="공지">
                  <Bell size={18} strokeWidth={2} />
                  {banners.length > 0 && (
                    <span className="absolute top-2 right-2 rounded-full" style={{ width: 6, height: 6, background: 'var(--accent)' }} />
                  )}
                </button>
                <Popover open={bellOpen} onClose={() => setBellOpen(false)}>
                  <div className="flex items-center gap-2 px-3.5 py-2.5" style={{ borderBottom: '1px solid var(--line)' }}>
                    <Megaphone size={14} strokeWidth={2} style={{ color: 'var(--accent-ink)' }} />
                    <span className="t-ui">공지</span>
                  </div>
                  <BellList banners={banners} onNavigate={() => setBellOpen(false)} />
                </Popover>
              </div>

              <span className="hidden xl:flex items-center gap-1.5 t-small" style={{ color: 'var(--fg-2)' }} aria-label={SERVER_LABEL[serverStatus]}>
                <span className="rounded-full shrink-0" style={{ width: 8, height: 8, background: SERVER_DOT[serverStatus] }} />
                {SERVER_LABEL[serverStatus]}
              </span>

              <ThemeToggle />

              <button type="button" className="eb-btn-icon" onClick={() => setMenuOpen(true)} aria-label="메뉴">
                <MenuIcon size={18} strokeWidth={2} />
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* ===== 콘텐츠 ===== */}
      <div className="flex-1 flex flex-col max-w-[1360px] w-full mx-auto px-4 sm:px-10 py-6 pb-28 sm:pb-12">
        <div className="w-full sm:max-w-md mb-4">
          <SearchPill allowed={hasAgreedToWarning} onRequestAgreement={openWarningModal} />
        </div>
        <div key={activeTab} className="eb-page-enter flex-1 flex flex-col">
        {activeTab !== 0 && TABS[activeTab] && <div className="bc-head mb-5"><h1>{TABS[activeTab].label}</h1><small>{TABS[activeTab].intro}</small></div>}
        {activeTab === 0 && <MainHall rankingData={rankingData} focusTag={focusTag} error={rankingError} onShowRankings={() => setActiveTab(2)} />}
        {activeTab === 1 && <PlotRankingList rankingData={rankingData} />}
        {activeTab === 2 && <div className="flex flex-col gap-6"><CreatorRankingList /><MonthlyHallOfFame /></div>}
        {activeTab === 3 && <GrowthRanking />}
        {activeTab === 4 && (
          <TagTrendCards
            tagScores={rankingData?.tagScores ?? null}
            tagScoresDelta={rankingData?.tagScoresDelta ?? null}
            tagTrend={rankingData?.tagTrend ?? null}
            onTagClick={handleTagJump}
          />
        )}
        {activeTab === 5 && <FavoritesPanel />}
        </div>
      </div>

      {/* ===== 모바일 하단 내비: 64 + safe area ===== */}
      <nav
        className="bc-tabbar sm:hidden fixed inset-x-0 bottom-0 z-40"
        aria-label="하단 탭"
        style={{ height: 'calc(64px + env(safe-area-inset-bottom, 0px))', paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {MOBILE_TABS.map((tab) => (
          <button key={tab.short} type="button" onClick={() => setActiveTab(tab.index)} aria-current={activeTab === tab.index ? 'page' : undefined}>
            {tab.short}
          </button>
        ))}
      </nav>

      {/* ===== 메뉴: PWA 설치 + 부가 메뉴 + 공지 ===== */}
      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="메뉴">
        <div className="flex flex-col gap-4 -mt-2">
          <div className="flex items-center justify-between">
            <span className="t-small" style={{ color: 'var(--fg-2)' }} aria-label={SERVER_LABEL[serverStatus]}>
              <span className="rounded-full inline-block mr-1.5" style={{ width: 8, height: 8, background: SERVER_DOT[serverStatus] }} />
              {SERVER_LABEL[serverStatus]}
            </span>
          </div>

          <div className="flex flex-col" style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-m)', overflow: 'hidden' }}>
            {!isInstalled && <MenuRow Icon={Download} label="앱으로 설치" tag="앱" onClick={handleInstallApp} />}
            <MenuRow Icon={Hash} label="인기 태그" onClick={() => { setMenuOpen(false); setActiveTab(4); }} />
            <MenuRow Icon={Globe} label="오픈월드 입장" tag="베타" onClick={() => { setMenuOpen(false); navigate('/world'); }} />
            <MenuRow Icon={History} label="업데이트 로그" onClick={() => { setMenuOpen(false); setShowChangelogModal(true); }} />
            <MenuRow Icon={Database} label="데이터 수집 안내" onClick={() => { setMenuOpen(false); setShowDataModal(true); }} />
          </div>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <Megaphone size={14} strokeWidth={2} style={{ color: 'var(--accent-ink)' }} />
              <span className="t-ui">공지</span>
            </div>
            <div style={{ border: '1px solid var(--line)', borderRadius: 'var(--radius-m)', overflow: 'hidden' }}>
              <BellList banners={banners} onNavigate={() => setMenuOpen(false)} />
            </div>
          </div>
        </div>
      </Modal>

      <ChangelogModal isOpen={showChangelogModal} onClose={() => setShowChangelogModal(false)} />
      <DataCollectionModal isOpen={showDataModal} onClose={() => setShowDataModal(false)} />
      <SearchWarningModal isOpen={showWarningModal} onClose={closeWarningModal} />
    </div>
  );
}
