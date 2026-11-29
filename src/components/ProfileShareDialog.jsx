import { useRef, useState } from 'react';
import { formatNumber } from '../utils/tierCalculator';
import Modal from './ui/Modal';

export default function ProfileShareDialog({ open, onClose, profile, tierLabel, rank, highlights, onShowRecap }) {
  const [metric, setMetric] = useState('total');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const cardRef = useRef(null);
  const options = [
    { id: 'total', label: '총 대화', value: highlights.total == null ? '집계 대기' : formatNumber(highlights.total) },
    { id: 'growth', label: '7일 증가', value: highlights.sevenDay ? `${highlights.sevenDay.delta >= 0 ? '+' : '-'}${formatNumber(Math.abs(highlights.sevenDay.delta))}` : null },
    { id: 'million', label: '100만 플롯', value: `${highlights.millionCount}개` },
  ];
  const selected = options.find(option => option.id === metric) || options[0];

  const saveImage = async () => {
    if (!cardRef.current || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const [{ toBlob }] = await Promise.all([import('html-to-image'), document.fonts.ready]);
      const blob = await toBlob(cardRef.current, { pixelRatio: 2, backgroundColor: getComputedStyle(cardRef.current).backgroundColor });
      if (!blob) throw new Error('Image generation failed');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ego-bloom-${profile.username || profile.id}-${metric}.png`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('이미지를 저장했어요.');
    } catch {
      setMessage('이미지를 저장하지 못했어요. 다시 시도해 주세요.');
    } finally {
      setSaving(false);
    }
  };

  const copyLink = async () => {
    try {
      const url = new URL(window.location.href);
      url.hash = '';
      await navigator.clipboard.writeText(url.href);
      setMessage('프로필 링크를 복사했어요.');
    } catch {
      setMessage('링크를 복사하지 못했어요. 주소창의 링크를 복사해 주세요.');
    }
  };

  return <Modal open={open} onClose={onClose} title="공유 카드" className="creator-share-dialog">
    <div className="creator-share-layout">
      <div className="creator-share-card" ref={cardRef} aria-label="공유 카드 미리보기">
        <span className="creator-share-brand">EGO-BLOOM</span>
        <strong className="creator-share-name">{profile.nickname}</strong>
        <span className="creator-share-handle">@{(profile.username || '').replace(/^@/, '')}</span>
        <span className="creator-share-tier">{tierLabel}{rank ? `, 제작자 랭킹 ${rank}위` : ''}</span>
        <strong className="creator-share-value">{selected.value}<small>{selected.label}</small></strong>
        <span className="creator-share-foot">100만 대화 플롯 {highlights.millionCount}개<br />{new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())} 기준</span>
      </div>
      <div className="creator-share-controls">
        <p>대표 수치</p>
        <div className="creator-share-options">{options.map(option => <button key={option.id} type="button" aria-pressed={metric === option.id} disabled={option.value == null} onClick={() => setMetric(option.id)}>{option.label}</button>)}</div>
        <button type="button" className="eb-btn eb-btn-primary" onClick={saveImage} disabled={saving}>{saving ? '저장 중' : '이미지 저장'}</button>
        <button type="button" className="eb-btn eb-btn-secondary" onClick={copyLink}>링크 복사</button>
        {onShowRecap && <button type="button" className="eb-btn eb-btn-secondary" onClick={onShowRecap}>리캡 카드</button>}
        {message && <p className="creator-share-message" role="status">{message}</p>}
      </div>
    </div>
  </Modal>;
}
