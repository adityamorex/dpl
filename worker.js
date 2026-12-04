// Cloudflare Worker: serves ./public as static assets and relays friend rooms.
// Each 4-letter room code maps to one Durable Object holding at most a host and a guest.
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') {
      const code = (url.searchParams.get('room') || '').toUpperCase();
      if (!/^[A-Z]{4}$/.test(code)) return new Response('bad room', { status: 400 });
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

export class Room {
  constructor(ctx) { this.ctx = ctx; }

  async fetch(req) {
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('expected websocket', { status: 426 });
    const role = new URL(req.url).searchParams.get('role');
    const [client, server] = Object.values(new WebSocketPair());
    const host = this.ctx.getWebSockets('host')[0];
    const guest = this.ctx.getWebSockets('guest')[0];
    let err = null;
    if (role !== 'host' && role !== 'guest') err = 'bad';
    else if (role === 'host' && host) err = 'taken';
    else if (role === 'guest' && !host) err = 'noroom';
    else if (role === 'guest' && guest) err = 'full';
    if (err) {
      server.accept();
      server.send(JSON.stringify({ t: 'err', m: err }));
      server.close(1000, err);
      return new Response(null, { status: 101, webSocket: client });
    }
    this.ctx.acceptWebSocket(server, [role]);
    server.send(JSON.stringify({ t: 'ok' }));
    const all = this.ctx.getWebSockets();
    for (const ws of all) { try { ws.send(JSON.stringify({ t: 'peer', n: all.length })); } catch (e) { } }
    return new Response(null, { status: 101, webSocket: client });
  }

  other(ws) {
    const role = this.ctx.getTags(ws)[0];
    return this.ctx.getWebSockets(role === 'host' ? 'guest' : 'host')[0];
  }

  webSocketMessage(ws, msg) {
    const o = this.other(ws);
    if (o) { try { o.send(msg); } catch (e) { } }
  }

  webSocketClose(ws, code, reason) {
    const role = this.ctx.getTags(ws)[0];
    const o = this.other(ws);
    if (o) { try { o.send(JSON.stringify({ t: 'peer', n: 1, left: role })); } catch (e) { } }
    try { ws.close(code, reason); } catch (e) { }
  }

  webSocketError(ws) { this.webSocketClose(ws, 1011, 'error'); }
}
