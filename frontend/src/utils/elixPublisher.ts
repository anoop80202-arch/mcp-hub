// ELIX publisher provenance: catalog assertions are not a security review.
export type Publisher = 'official' | 'third-party' | 'unverified';
export const publisherLabels: Record<Publisher,string> = {
  official: 'Official', 'third-party': 'Third-party', unverified: 'Unverified',
};
// Exact known identities, not fuzzy matching on names, icons or tags.
// https://github.com/github/github-mcp-server
// https://github.com/lharries/whatsapp-mcp
export function knownPublisher(identity: string): Publisher {
  const id = identity.toLowerCase().replace(/^io\.github\./, '');
  if (id === 'github/github-mcp-server') return 'official';
  if (id === 'lharries/whatsapp-mcp') return 'third-party';
  return 'unverified';
}
export function marketPublisher(server: {name:string; author?:{name?:string}; is_official?:boolean}): Publisher {
  const known = knownPublisher(server.author?.name + '/' + server.name);
  if (known !== 'unverified') return known;
  if (server.is_official === true) return 'official';
  if (server.is_official === false) return 'third-party';
  return 'unverified';
}
