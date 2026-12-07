import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Plus, ChevronRight, AlertCircle, Server as ServerIcon, Zap, CircleHelp } from 'lucide-react';
import { useServerData } from '@/hooks/useServerData';
import { useCostData } from '@/hooks/useCostData';
import { formatTokens } from '@/utils/contextCost';
import { Server } from '@/types';
import { ServerStatusDot } from '@/components/ui/StatusDot';
import './elix-dashboard.css';

const SkeletonLine = ({ width = '100%', height = 10 }: { width?: number | string; height?: number }) => <span aria-hidden="true" className="hub-skeleton block" style={{ width, height }} />;
const transportLabel = (t: ReturnType<typeof useTranslation>['t'], type?: string) => {
  if (type === 'stdio') return t('server.typeStdio') || 'stdio';
  if (type === 'sse') return t('server.typeSse') || 'sse';
  if (type === 'streamable-http') return t('server.typeStreamableHttp') || 'http';
  if (type === 'openapi') return t('server.typeOpenapi') || 'openapi';
  return type || '—';
};

const DashboardPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { allServers, error, setError, isLoading, hasLoadedServers, fetchAttempts, triggerRefresh } = useServerData({ refreshOnMount: true });
  const { serverCosts, loading: costsLoading } = useCostData();
  const stats = useMemo(() => ({
    total: allServers.length,
    online: allServers.filter((s: Server) => s.status === 'connected').length,
    disabled: allServers.filter((s: Server) => s.enabled === false).length,
    offline: allServers.filter((s: Server) => s.status === 'disconnected' && s.enabled !== false).length,
    connecting: allServers.filter((s: Server) => (s.status === 'connecting' || s.status === 'oauth_required') && s.enabled !== false).length,
    tools: allServers.reduce((acc, s) => acc + (s.tools?.length || 0), 0),
  }), [allServers]);
  const footprint = useMemo(() => serverCosts.filter((c) => c.connected).reduce((acc, c) => acc + c.exposed, 0), [serverCosts]);
  const showSkeleton = !hasLoadedServers && fetchAttempts === 0;
  const unavailable = !hasLoadedServers && fetchAttempts > 0;
  const busy = showSkeleton || isLoading;
  const cards = [
    { label: t('pages.dashboard.totalServers'), value: stats.total },
    { label: t('pages.dashboard.onlineServers'), value: stats.online },
    { label: t('pages.dashboard.connectingServers'), value: stats.connecting },
    { label: t('pages.dashboard.offlineServers'), value: stats.offline },
    { label: t('pages.dashboard.disabledServers'), value: stats.disabled },
    { label: t('server.tools'), value: stats.tools },
  ];
  return (
    <div className="elix-dashboard">
      <header className="elix-dash-header">
        <div><h1>Dashboard</h1><p>Manage your MCP servers.</p></div>
        <div className="elix-dash-actions">
          <button type="button" className="elix-dash-button" disabled={busy} aria-busy={busy} onClick={() => triggerRefresh()}><RefreshCw size={15} className={busy ? 'animate-spin' : ''}/>{t('common.refresh')}</button>
          <button type="button" className="elix-dash-button primary" onClick={() => navigate('/servers')} disabled={showSkeleton}><Plus size={17}/>{t('server.add')}</button>
        </div>
      </header>
      {error && <div className="elix-dash-error" role="alert"><AlertCircle size={17}/><span>{error}</span><button type="button" onClick={() => setError(null)} aria-label={t('app.closeButton')}>×</button></div>}
      <section className="elix-dash-stat-grid" aria-label="Server statistics">
        {cards.map(({ label, value }) => <article key={label} className="elix-dash-panel elix-dash-stat"><div className="elix-dash-stat-head"><span>{label}</span></div><strong>{showSkeleton ? <SkeletonLine width={36} height={25}/> : unavailable ? '—' : value}</strong></article>)}
      </section>
      <div className="elix-dash-section-head"><div><h2>Installed servers</h2><p>Connection status and available tools.</p></div><button type="button" className="elix-dash-button" onClick={() => navigate('/servers')}>{t('common.viewAll') || 'View all'} <ChevronRight size={14}/></button></div>
      <section className="elix-dash-server-grid">
        {showSkeleton ? Array.from({length:3},(_,i) => <article className="elix-dash-panel elix-dash-server" key={i}><SkeletonLine width="65%" height={20}/><SkeletonLine width="85%" height={12}/><SkeletonLine width="50%" height={12}/></article>) : allServers.length ? allServers.slice(0,6).map(s => <button type="button" key={s.name} className="elix-dash-panel elix-dash-server" onClick={() => navigate('/servers')}><div className="elix-dash-server-top"><span className="elix-dash-avatar"><ServerIcon size={21}/></span><div className="elix-dash-server-title"><strong>{s.name}</strong><small>{transportLabel(t,s.config?.type)}</small></div><ChevronRight size={16}/></div><div className="elix-dash-server-status"><ServerStatusDot status={s.status} enabled={s.enabled} startOnDemand={s.config?.startOnDemand === true}/>{s.error && <AlertCircle size={15} className="text-[var(--hub-err)]"/>}<span className="elix-dash-enabled">{s.enabled === false ? 'Disabled' : 'Enabled'}</span></div><div className="elix-dash-server-footer"><span><b>{s.tools?.length || 0}</b> {t('server.tools')}</span></div></button>) : <div className="elix-dash-panel elix-dash-empty"><ServerIcon size={26}/><strong>{unavailable ? 'Unable to load servers' : 'No servers added yet'}</strong><p>{unavailable ? 'Refresh the dashboard to try again.' : 'Browse the MCP Store to connect your first server.'}</p><button type="button" className="elix-dash-button" onClick={() => unavailable ? triggerRefresh() : navigate('/market')}>{unavailable ? 'Refresh' : 'Browse store'}</button></div>}
      </section>
      <div className="elix-dash-bottom-grid">
        <section className="elix-dash-panel elix-dash-block"><div className="elix-dash-section-head"><div><h2>Context footprint</h2><p>Exposed tools on connected servers.</p></div><Zap size={20}/></div><div className="elix-dash-footprint">{costsLoading ? <SkeletonLine width={72} height={32}/> : formatTokens(footprint)}</div><div className="elix-dash-note"><CircleHelp size={16}/><span>Publisher identity is separate from connection status. Verify the source of a server before installing or granting access.</span></div></section>
      </div>
    </div>
  );
};
export default DashboardPage;
