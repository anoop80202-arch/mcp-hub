import {Link} from 'react-router-dom';
import {useInstalledApps} from '@/contexts/InstalledAppsContext';
export default function InstalledAppNotice(){
 const {newApps,dismiss}=useInstalledApps();
 if(!newApps.length)return null;
 return <div role="status" className="mcp-new-app-notice"><span><strong>{newApps.map(a=>a.title).join(', ')}</strong> detected. Review supported integration options.</span><Link to="/market?tab=installed" onClick={dismiss}>Review setup</Link><button onClick={dismiss} aria-label="Dismiss new app notice">Dismiss</button></div>;
}
