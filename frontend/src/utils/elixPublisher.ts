import { vendorCatalog } from './elixVendorCatalog.js';
export type Publisher = 'official' | 'third-party' | 'unverified';
export const publisherLabels: Record<Publisher,string> = {official:'Official','third-party':'Third-party',unverified:'Unverified'};
const identities = new Set(vendorCatalog.flatMap(v => v.identities));
export function knownPublisher(identity:string): Publisher {
  const id = identity.toLowerCase().replace(/^io\.github\./, '');
  if (id === 'lharries/whatsapp-mcp') return 'third-party';
  return identities.has(id) ? 'official' : 'unverified';
}
export function marketPublisher(server:{name:string;author?:{name?:string};is_official?:boolean}): Publisher {
  for (const id of [server.name,(server.author?.name || '') + '/' + server.name]) {
    const known = knownPublisher(id);
    if (known !== 'unverified') return known;
  }
  return server.is_official === false ? 'third-party' : 'unverified';
}
