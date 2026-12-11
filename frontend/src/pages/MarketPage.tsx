import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Search, AlertCircle, X, ChevronDown } from 'lucide-react';
import {
  MarketServer,
  ServerConfig,
  RegistryServerEntry,
  RegistryServerData,
} from '@/types';
import { useMarketData } from '@/hooks/useMarketData';
import { useRegistryData } from '@/hooks/useRegistryData';
import { useToast } from '@/contexts/ToastContext';
import { apiPost } from '@/utils/fetchInterceptor';
import {
  getInitialMarketPerPage,
  MARKET_PAGE_SIZE_OPTIONS,
  saveMarketPerPage,
} from '@/utils/marketPagination';
import { slugifyServerName } from '@/utils/serverName';
import MarketServerCard from '@/components/MarketServerCard';
import MarketServerDetail from '@/components/MarketServerDetail';
import RegistryServerCard from '@/components/RegistryServerCard';
import RegistryServerDetail from '@/components/RegistryServerDetail';
import Pagination from '@/components/ui/Pagination';
import CursorPagination from '@/components/ui/CursorPagination';
import HostedMarket from './HostedMarket';
import VendorMarket from './VendorMarket';
import WhatsAppSetup from './WhatsAppSetup';
import TelegramSetup from './TelegramSetup';
import RedditSetup from './RedditSetup';
import WebCatalog from './WebCatalog';
import InstalledAppsPage from './InstalledAppsPage';
import PriorityCommunityIntegrations from './PriorityCommunityIntegrations';
import {useInstalledApps} from '@/contexts/InstalledAppsContext';
import './McpStore.css';
import AppIcon from '@/components/AppIcon';
import { useServerContext } from '@/contexts/ServerContext';
import MarketCategories from '@/components/MarketCategories';
import ElixPublisherGrid, { PublisherFilters } from '@/components/ElixPublisherGrid';
import { paginatePublisher, type PublisherFilter } from '@/utils/catalogPublisherFilter';
import { knownPublisher, marketPublisher } from '@/utils/elixPublisher';

const LegacyMarket: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { serverName } = useParams<{ serverName?: string }>();
  const { showToast } = useToast();
  const { allServers: configuredServers, triggerRefresh } = useServerContext();

  const [searchParams] = useSearchParams();
  // The cloud (MCPRouter) tab is hidden; only 'local' and 'registry' remain.
  const currentTab: 'local' | 'registry' =
    searchParams.get('tab') === 'registry' ? 'registry' : 'local';
  const isLocalTab = currentTab === 'local';
  const isRegistryTab = currentTab === 'registry';
  const [sharedServersPerPage, setSharedServersPerPage] = useState(getInitialMarketPerPage);
  const [communityFilter,setCommunityFilter]=useState<PublisherFilter>('all');
  const [communityPage,setCommunityPage]=useState(1);

  const {
    servers: localServers,
    allServers: allLocalServers,
    categories: localCategories,
    loading: localLoading,
    error: localError,
    setError: setLocalError,
    searchServers: searchLocalServers,
    filterByCategory: filterLocalByCategory,
    filterByTag: filterLocalByTag,
    selectedCategory: selectedLocalCategory,
    selectedTag: selectedLocalTag,
    installServer: installLocalServer,
    fetchServerByName: fetchLocalServerByName,
    isServerInstalled,
    currentPage: localCurrentPage,
    totalPages: localTotalPages,
    changePage: changeLocalPage,
    serversPerPage: localServersPerPage,
    changeServersPerPage: changeLocalServersPerPage,
  } = useMarketData(sharedServersPerPage, true);

  const {
    servers: registryServers,
    allServers: allRegistryServers,
    loading: registryLoading,
    error: registryError,
    setError: setRegistryError,
    searchServers: searchRegistryServers,
    clearSearch: clearRegistrySearch,
    fetchServerByName: fetchRegistryServerByName,
    fetchServerVersions: fetchRegistryServerVersions,
    currentPage: registryCurrentPage,
    totalPages: registryTotalPages,
    hasNextPage: registryHasNextPage,
    hasPreviousPage: registryHasPreviousPage,
    changePage: changeRegistryPage,
    goToNextPage: goToRegistryNextPage,
    goToPreviousPage: goToRegistryPreviousPage,
    serversPerPage: registryServersPerPage,
    changeServersPerPage: changeRegistryServersPerPage,
  } = useRegistryData({
    serversPerPage: sharedServersPerPage,
    active: isRegistryTab && !serverName,
  });

  const [selectedServer, setSelectedServer] = useState<MarketServer | null>(null);
  const [selectedRegistryServer, setSelectedRegistryServer] = useState<RegistryServerEntry | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [registrySearchQuery, setRegistrySearchQuery] = useState('');
  const [installing, setInstalling] = useState(false);
  const [installedRegistryServers, setInstalledRegistryServers] = useState<Set<string>>(new Set());

  useEffect(() => {
    const loadServerDetails = async () => {
      if (serverName) {
        if (currentTab === 'registry') {
          const serverEntry = await fetchRegistryServerByName(serverName);
          if (serverEntry) setSelectedRegistryServer(serverEntry);
          else navigate('/market?tab=registry');
        } else {
          const server = await fetchLocalServerByName(serverName);
          if (server) setSelectedServer(server);
          else navigate('/market?tab=local');
        }
      } else {
        setSelectedServer(null);
        setSelectedRegistryServer(null);
      }
    };
    loadServerDetails();
  }, [
    serverName,
    currentTab,
    fetchLocalServerByName,
    fetchRegistryServerByName,
    navigate,
  ]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentTab === 'local') {setCommunityPage(1);searchLocalServers(searchQuery);}
    else if (currentTab === 'registry') searchRegistryServers(registrySearchQuery);
  };

  const handleClearFilters = () => {
    if (currentTab === 'local') {
      setSearchQuery('');
      setCommunityPage(1);
      setCommunityFilter('all');
      filterLocalByCategory('');
    } else if (currentTab === 'registry') {
      setRegistrySearchQuery('');
      clearRegistrySearch();
    }
  };

  const openRegistryServer = (entry: RegistryServerEntry) => {
    const name = entry.server?.name;
    if (name) navigate(`/market/${encodeURIComponent(name)}?tab=registry`);
  };

  const handleBackToList = () => navigate(`/market?tab=${currentTab}`);

  const handleLocalInstall = async (server: MarketServer, config: ServerConfig) => {
    try {
      setInstalling(true);
      const success = await installLocalServer(server, config);
      if (!success) return false;
      triggerRefresh();
      if(config.command&&(!config.type||config.type==='stdio')){
        showToast('Integration added. ELIX will report its background connection result in Servers.','info');
        navigate('/servers');
      }else showToast(t('market.installSuccess', { serverName: server.display_name }), 'success');
      return true;
    } finally {
      setInstalling(false);
    }
  };

  const handleRegistryInstall = async (server: RegistryServerData, config: ServerConfig, name?: string) => {
    try {
      setInstalling(true);
      // Registry names are reverse-DNS (`io.github.user/weather`); the `/` is
      // not part of the MCP tool-name charset, so slugify before creating.
      const payload = { name: name || slugifyServerName(server.name), config };
      const result = await apiPost('/servers', payload);
      if (!result.success) {
        showToast(result?.message || t('server.addError'), 'error');
        return false;
      }
      setInstalledRegistryServers((prev) => new Set(prev).add(server.name));
      if(config.command&&(!config.type||config.type==='stdio')){
        showToast('Integration added. ELIX will report its background connection result in Servers.','info');
        navigate('/servers');
      }else showToast(t('registry.installSuccess', { name: server.title || server.name }), 'success');
      triggerRefresh();
      return true;
    } catch (error) {
      showToast(
        t('registry.installError', { error: error instanceof Error ? error.message : String(error) }),
        'error',
      );
      return false;
    } finally {
      setInstalling(false);
    }
  };

  const handlePageChange = (page: number) => {
    if (currentTab === 'local') setCommunityPage(page);
    else changeRegistryPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeItemsPerPage = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextPerPage = saveMarketPerPage(parseInt(e.target.value, 10));
    setSharedServersPerPage(nextPerPage);
    if (isLocalTab) {setCommunityPage(1);changeLocalServersPerPage(nextPerPage);}
    else changeRegistryServersPerPage(nextPerPage);
  };

  if (selectedServer) {
    return (
      <MarketServerDetail
        server={selectedServer}
        onBack={handleBackToList}
        onInstall={handleLocalInstall}
        installing={installing}
        isInstalled={isServerInstalled(selectedServer.name)}
      />
    );
  }

  if (selectedRegistryServer) {
    return (
      <RegistryServerDetail
        serverEntry={selectedRegistryServer}
        onBack={handleBackToList}
        onInstall={handleRegistryInstall}
        installing={installing}
        isInstalled={installedRegistryServers.has(selectedRegistryServer.server.name) || configuredServers.some(s => s.name === slugifyServerName(selectedRegistryServer.server.name))}
        fetchVersions={fetchRegistryServerVersions}
      />
    );
  }

  const community = paginatePublisher(allLocalServers,communityFilter,marketPublisher,communityPage,localServersPerPage);
  const servers = isLocalTab ? community.items : registryServers;
  const allServers = isLocalTab ? allLocalServers : allRegistryServers;
  const categories = isLocalTab ? localCategories : [];
  const loading = isLocalTab ? localLoading : registryLoading;
  const error = isLocalTab ? localError : registryError;
  const setError = isLocalTab ? setLocalError : setRegistryError;
  const selectedCategory = isLocalTab ? selectedLocalCategory : '';
  const selectedTag = isLocalTab ? selectedLocalTag : '';
  const currentPage = isLocalTab ? community.page : registryCurrentPage;
  const totalPages = isLocalTab ? Math.max(1,Math.ceil(community.total/localServersPerPage)) : registryTotalPages;
  const serversPerPage = isLocalTab ? localServersPerPage : registryServersPerPage;

  return (
    <div>
      {error && (
        <div
          className="hub-card flex items-center justify-between gap-3 mb-4"
          style={{
            padding: '10px 14px',
            borderColor: 'oklch(0.85 0.1 25)',
            background: 'oklch(0.97 0.03 25)',
            color: 'oklch(0.4 0.18 25)',
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertCircle size={14} className="flex-shrink-0" />
            <span className="truncate text-[13px]">{error}</span>
          </div>
          <button className="hub-icon-btn sm" onClick={() => setError(null)}>
            <X size={13} />
          </button>
        </div>
      )}

      {/* Search bar */}
      {(isLocalTab || isRegistryTab) && (
        <form onSubmit={handleSearch} className="hub-card flex items-center gap-2 px-3 mb-5" style={{ padding: 6 }}>
          <Search size={16} style={{ color: 'var(--hub-ink-3)', margin: '0 6px 0 6px' }} />
          <input
            type="text"
            value={isRegistryTab ? registrySearchQuery : searchQuery}
            onChange={(e) => {
              if (isRegistryTab) setRegistrySearchQuery(e.target.value);
              else setSearchQuery(e.target.value);
            }}
            placeholder={
              isRegistryTab ? t('registry.searchPlaceholder') : t('market.searchPlaceholder')
            }
            className="flex-1 bg-transparent outline-none"
            style={{ height: 32, fontSize: 14, color: 'var(--hub-ink)' }}
          />
          <button type="submit" className="hub-btn">
            {t('common.search')}
          </button>
          {((isLocalTab && (searchQuery || selectedCategory || selectedTag)) ||
            (isRegistryTab && registrySearchQuery)) && (
            <button type="button" onClick={handleClearFilters} className="hub-btn ghost">
              {t('common.clear')}
            </button>
          )}
        </form>
      )}

      <div className={isLocalTab ? 'grid gap-5 lg:grid-cols-[180px_minmax(0,1fr)]' : ''}>
        {isLocalTab && (
          <MarketCategories
            categories={categories.map((name) => ({ slug: name, name }))}
            selected={selectedCategory}
            onSelect={category=>{setCommunityPage(1);filterLocalByCategory(category);}}
            total={allLocalServers.length}
          />
        )}
        <div className="min-w-0">
          {isLocalTab ? <><PublisherFilters value={communityFilter} options={['all','third-party','unverified']} onChange={value=>{setCommunityFilter(value);setCommunityPage(1);}}/><p className="elix-catalog-note mb-3">Community integrations only. Unverified entries are separate; filters apply across all matching servers.</p></> : <p className="elix-catalog-note mb-3">Browse the public registry without hiding results on individual pages. For publisher-specific browsing, use <Link to="/market?tab=official" className="underline">Official</Link> or <Link to="/market?tab=local" className="underline">Third-party</Link>.</p>}
          {loading ? (
            <div className="hub-card p-6 text-center" style={{ color: 'var(--hub-ink-3)' }}>
              {t('app.loading')}
            </div>
          ) : servers.length === 0 ? (
            <div className="hub-card p-10 text-center" style={{ color: 'var(--hub-ink-3)' }}>
              {isLocalTab ? t('market.noServers') : t('registry.noServers')}
            </div>
          ) : (
            <>
              <ElixPublisherGrid<MarketServer | RegistryServerEntry>
                items={servers}
                classify={(server) => isLocalTab ? marketPublisher(server as MarketServer) : knownPublisher((server as RegistryServerEntry).server.name)}
                render={(server) =>
                  isLocalTab ? (
                    <MarketServerCard
                      key={(server as MarketServer).name}
                      server={server as MarketServer}
                      to={`/market/${encodeURIComponent((server as MarketServer).name)}?tab=local`}
                    />
                  ) : (
                    <RegistryServerCard
                      key={`${(server as RegistryServerEntry).server.name}@${(server as RegistryServerEntry).server.version}`}
                      serverEntry={server as RegistryServerEntry}
                      onClick={openRegistryServer}
                    />
                  )
                }
              />

              <div
                className="flex items-center mt-4 text-[12px]"
                style={{ color: 'var(--hub-ink-3)' }}
              >
                <div className="flex-[2]">
                  {isLocalTab
                    ? t('market.showing', {
                        from: (currentPage - 1) * serversPerPage + 1,
                        to: Math.min(currentPage * serversPerPage, community.total),
                        total: community.total,
                      })
                    : t('registry.showing', {
                        from: (currentPage - 1) * serversPerPage + 1,
                        to: (currentPage - 1) * serversPerPage + servers.length,
                        total: allServers.length + (registryHasNextPage ? '+' : ''),
                      })}
                </div>
                <div className="flex-[4] flex justify-center">
                  {isRegistryTab ? (
                    <CursorPagination
                      currentPage={currentPage}
                      hasNextPage={registryHasNextPage}
                      hasPreviousPage={registryHasPreviousPage}
                      onNextPage={goToRegistryNextPage}
                      onPreviousPage={goToRegistryPreviousPage}
                    />
                  ) : (
                    <Pagination
                      currentPage={currentPage}
                      totalPages={totalPages}
                      onPageChange={handlePageChange}
                    />
                  )}
                </div>
                <div className="flex-[2] flex items-center justify-end gap-2">
                  <label htmlFor="perPage">
                    {isLocalTab ? t('market.perPage') : t('registry.perPage')}:
                  </label>
                  <div className="relative">
                    <select
                      id="perPage"
                      value={serversPerPage}
                      onChange={handleChangeItemsPerPage}
                      className="hub-input pr-7"
                      style={{ height: 26, width: 70, padding: '0 6px', fontSize: 12 }}
                    >
                      {MARKET_PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={11}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      style={{ color: 'var(--hub-ink-3)' }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default function MarketPage() {
  const { t } = useTranslation();
  const { serverName } = useParams<{ serverName?: string }>();
  const [query] = useSearchParams();
  const tab = query.get('tab');
  const {apps}=useInstalledApps();
  const active = tab === 'registry' || tab === 'local' || tab === 'hosted' || tab === 'whatsapp' || tab === 'telegram' || tab === 'reddit' || tab === 'youtube' || tab === 'official' || tab === 'installed' || tab === 'organic' ? tab : query.has('entry') ? 'hosted' : 'web';

  if (serverName) return <LegacyMarket />;
  const showHostedDetail = active === 'hosted' && query.has('entry');

  const tabs = [
    {id:'web',href:'/market',label:'Explore'},
    {id:'installed',href:'/market?tab=installed',label:'Installed'+(apps.some(a=>a.presence==='detected')?' ('+apps.filter(a=>a.presence==='detected').length+')':'')},
    {id:'official',href:'/market?tab=official',label:'Official'},
    {id:'local',href:'/market?tab=local',label:'Third-party'},
  ];

  return (
    <div className="mcp-store-shell">
      <h1 hidden={showHostedDetail} className="hub-h1 mb-5">
        MCP Store
      </h1>
      {!showHostedDetail && <p className="elix-catalog-note mb-5">Discover and connect MCP servers to your ELIX agent.</p>}
      {!showHostedDetail&&<nav aria-label={t('nav.market')} className="mcp-store-tabs">{tabs.map(({id,href,label})=><Link key={id} to={href} className="mcp-store-tab" aria-current={id===active||(id==='local'&&(active==='whatsapp'||active==='telegram'||active==='reddit'||active==='youtube'||active==='organic'))?'page':undefined}>{label}</Link>)}</nav>}
      {active === 'web' ? <WebCatalog key="explore" /> : active === 'organic' ? <PriorityCommunityIntegrations /> : active === 'installed' ? <InstalledAppsPage /> : active === 'official' ? <VendorMarket /> : active === 'hosted' ? <HostedMarket /> : active === 'whatsapp' ? <WhatsAppSetup /> : active === 'telegram' ? <TelegramSetup /> : active === 'reddit' ? <RedditSetup /> : active === 'youtube' ? <><Link to="/market?tab=local" className="hub-btn ghost mb-4">Back to Third-party</Link><section className="hub-card p-4">YouTube does not require a managed MCP preset. Use authorized browser UI for YouTube operations. Existing server configurations can be managed in <Link className="underline" to="/servers">Servers</Link>.</section></> : <>
        {active === 'local' && <section className="hub-card p-4 mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><AppIcon name="WhatsApp" size={40}/><div><h2 className="font-medium">WhatsApp · community integration</h2><p className="elix-catalog-note">Guided setup, mobile QR pairing and local MCP tools.</p></div></div><Link to="/market?tab=whatsapp" className="hub-btn primary">{apps.some(a=>a.id==='whatsapp'&&a.presence==='detected')?'Set up WhatsApp':'View WhatsApp'}</Link></section>}
        {active==='local'?<><section className="hub-card p-4 mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><AppIcon name="Telegram" size={40}/><div><h2 className="font-medium">Telegram · community integration</h2><p className="elix-catalog-note">Private Windows runtime, QR pairing and everyday tools.</p></div></div><Link to="/market?tab=telegram" className="hub-btn primary">Set up Telegram</Link></section><section className="hub-card p-4 mb-4 flex items-center justify-between gap-3"><div className="flex items-center gap-3"><AppIcon name="Reddit" size={40}/><div><h2 className="font-medium">Reddit · Composio</h2><p className="elix-catalog-note">Managed account login · hosted MCP · developer provisioning required</p></div></div><Link to="/market?tab=reddit" className="hub-btn primary">Set up Reddit</Link></section><PriorityCommunityIntegrations/><WebCatalog key="community" mode="community"/></>:<LegacyMarket />}
      </>}
    </div>
  );
}
