import {resolveAppIcon,safePublisherIcon} from '../../frontend/src/utils/appIcons';
test('official entries, community apps and unknown fallbacks',()=>{
 expect(resolveAppIcon('GitHub','', 'github')).toBe('github');
 expect(resolveAppIcon('WhatsApp bridge','lharries/whatsapp-mcp')).toBe('whatsapp');
 expect(resolveAppIcon('Google Drive MCP')).toBe('googledrive');
 expect(resolveAppIcon('Notionish custom server')).toBeUndefined();
 expect(resolveAppIcon('Custom tool','','toString')).toBeUndefined();
});
test('publisher image URLs are limited to HTTPS without embedded credentials',()=>{
 expect(safePublisherIcon('https://example.com/logo.png')).toBe('https://example.com/logo.png');
 expect(safePublisherIcon('javascript:alert(1)')).toBeUndefined();
 expect(safePublisherIcon('http://localhost:3000/api/servers')).toBeUndefined();
 expect(safePublisherIcon('https://user:pass@example.com/a')).toBeUndefined();
});
