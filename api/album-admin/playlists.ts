import { adminConfig, isAuthenticated, readJson, reply, replyError, requireSameOrigin } from '../../server/album-admin/http.js';
import { playlistCatalog } from '../../server/album-admin/github.js';
import { AdminError } from '../../server/album-admin/upload.js';

async function handle(request: Request) {
  try {
    const config = adminConfig();
    if (!config || !isAuthenticated(request, config)) throw new AdminError(401, 'Unlock the editor first.');
    if (request.method === 'POST') requireSameOrigin(request);
    const body = request.method === 'POST' ? await readJson(request, 65536) : undefined;
    return reply(200, await playlistCatalog(config.githubToken, body));
  } catch (error) {
    return replyError(error);
  }
}

export { handle as GET, handle as POST };
