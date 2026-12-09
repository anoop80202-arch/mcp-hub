// Route only the selected upstream repository to the managed setup.
export function isManagedTelegram(row:{id:string;identity?:string;repo?:string}):boolean{
 return [row.id,row.identity,row.repo].some(value=>!!value&&/^(?:github:)?(?:https:\/\/github\.com\/)?(?:chigwell\/telegram-mcp|WireCatLabs\/tg-cli)(?:\.git)?\/?$/i.test(value));
}
