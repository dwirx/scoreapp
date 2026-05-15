/// <reference types="@cloudflare/workers-types" />

import type { Game } from "./types";
import {
  applyRoomAction,
  createRoomState,
  createRoomSummary,
  type RoomAction,
  type RoomMessage,
  type RoomState,
  type RoomSummary,
} from "./lib/realtime";

type Env = {
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD_HASH: string;
  ADMIN_SESSION_SECRET: string;
  ASSETS: Fetcher;
  INDEX: DurableObjectNamespace;
  ROOMS: DurableObjectNamespace;
};

type CreateRoomRequest = {
  game?: Game;
};

type AdminLoginRequest = {
  email?: string;
  password?: string;
};

const ADMIN_COOKIE = "score_admin";
const INDEX_NAME = "global-room-index";
const INDEX_STORAGE_KEY = "room-index";
const ROOM_STORAGE_KEY = "room-state";
const ROOM_ID_PATTERN = /^[A-Z0-9]{6,10}$/;
const SESSION_TTL_SECONDS = 60 * 60 * 8;

export class ScoreRoom {
  private roomState: RoomState | null = null;

  constructor(
    private readonly ctx: DurableObjectState,
    private readonly env: Env,
  ) {
    this.ctx.blockConcurrencyWhile(async () => {
      this.roomState =
        (await this.ctx.storage.get<RoomState>(ROOM_STORAGE_KEY)) ?? null;
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "POST" && url.pathname.endsWith("/init")) {
      return this.initializeRoom(request);
    }

    if (request.method === "DELETE" && url.pathname.endsWith("/admin-delete")) {
      return this.deleteRoom();
    }

    if (request.method === "GET" && url.pathname.includes("/api/rooms/")) {
      const state = await this.getState();

      return state
        ? json(state)
        : json({ error: "Room tidak ditemukan." }, 404);
    }

    if (request.method === "POST" && url.pathname.endsWith("/actions")) {
      return this.handleHttpAction(request);
    }

    if (request.method === "GET" && url.pathname.includes("/ws/rooms/")) {
      return this.handleWebSocket(request);
    }

    return json({ error: "Route room tidak ditemukan." }, 404);
  }

  async webSocketMessage(
    websocket: WebSocket,
    message: ArrayBuffer | string,
  ): Promise<void> {
    if (typeof message !== "string") {
      return;
    }

    try {
      const payload = JSON.parse(message) as {
        action?: RoomAction;
        type?: string;
      };

      if (payload.type !== "action" || !payload.action) {
        websocket.send(
          JSON.stringify({
            message: "Format pesan realtime tidak valid.",
            type: "error",
          } satisfies RoomMessage),
        );
        return;
      }

      const state = await this.applyAction(payload.action);
      this.broadcast(state);
    } catch {
      websocket.send(
        JSON.stringify({
          message: "Aksi realtime gagal diproses.",
          type: "error",
        } satisfies RoomMessage),
      );
    }
  }

  async webSocketClose(
    websocket: WebSocket,
    code: number,
    reason: string,
  ): Promise<void> {
    websocket.close(code, reason);
  }

  private async initializeRoom(request: Request): Promise<Response> {
    const body = (await request
      .json()
      .catch(() => null)) as CreateRoomRequest | null;

    if (!isGame(body?.game)) {
      return json({ error: "Data permainan tidak valid." }, 400);
    }

    if (!this.roomState) {
      const roomId = getRoomIdFromRequest(request);

      this.roomState = createRoomState(roomId, body.game);
      await this.persistState(this.roomState);
    }

    return json(this.roomState);
  }

  private async handleHttpAction(request: Request): Promise<Response> {
    const body = (await request.json().catch(() => null)) as {
      action?: RoomAction;
    } | null;

    if (!body?.action) {
      return json({ error: "Aksi tidak valid." }, 400);
    }

    const state = await this.applyAction(body.action);
    this.broadcast(state);

    return json(state);
  }

  private async handleWebSocket(request: Request): Promise<Response> {
    if (request.headers.get("Upgrade") !== "websocket") {
      return json({ error: "Endpoint ini membutuhkan WebSocket." }, 426);
    }

    const state = await this.getState();

    if (!state) {
      return json({ error: "Room tidak ditemukan." }, 404);
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair) as [WebSocket, WebSocket];

    this.ctx.acceptWebSocket(server);
    server.send(
      JSON.stringify({
        state,
        type: "snapshot",
      } satisfies RoomMessage),
    );

    return new Response(null, {
      status: 101,
      webSocket: client,
    });
  }

  private async applyAction(action: RoomAction): Promise<RoomState> {
    const current = await this.getRequiredState();
    const next = applyRoomAction(current, action);

    if (next !== current) {
      this.roomState = next;
      await this.persistState(next);
    }

    return next;
  }

  private broadcast(state: RoomState): void {
    const message = JSON.stringify({
      state,
      type: "snapshot",
    } satisfies RoomMessage);

    for (const websocket of this.ctx.getWebSockets()) {
      try {
        websocket.send(message);
      } catch {
        websocket.close(1011, "Broadcast gagal.");
      }
    }
  }

  private async deleteRoom(): Promise<Response> {
    this.roomState = null;
    await this.ctx.storage.deleteAll();

    for (const websocket of this.ctx.getWebSockets()) {
      websocket.close(1000, "Room dihapus admin.");
    }

    return json({ ok: true });
  }

  private async getState(): Promise<RoomState | null> {
    if (this.roomState) {
      return this.roomState;
    }

    const stored = await this.ctx.storage.get<RoomState>(ROOM_STORAGE_KEY);
    this.roomState = stored ?? null;

    return this.roomState;
  }

  private async getRequiredState(): Promise<RoomState> {
    const state = await this.getState();

    if (!state) {
      throw new Error("Room belum dibuat.");
    }

    return state;
  }

  private async persistState(state: RoomState): Promise<void> {
    await this.ctx.storage.put(ROOM_STORAGE_KEY, state);
    await updateRoomIndex(this.env, state);
  }
}

export class RoomIndex {
  private rooms: Record<string, RoomSummary> = {};

  constructor(private readonly ctx: DurableObjectState) {
    this.ctx.blockConcurrencyWhile(async () => {
      this.rooms =
        (await this.ctx.storage.get<Record<string, RoomSummary>>(
          INDEX_STORAGE_KEY,
        )) ?? {};
    });
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const roomId = getAdminRoomIdFromPath(url.pathname);

    if (request.method === "GET") {
      return json({
        rooms: Object.values(this.rooms).sort((first, second) =>
          second.updatedAt.localeCompare(first.updatedAt),
        ),
      });
    }

    if (request.method === "POST") {
      const body = (await request.json().catch(() => null)) as {
        state?: RoomState;
      } | null;

      if (!body?.state) {
        return json({ error: "State room tidak valid." }, 400);
      }

      this.rooms[body.state.roomId] = createRoomSummary(
        body.state,
        this.rooms[body.state.roomId]?.createdAt,
      );
      await this.persistRooms();

      return json({ ok: true });
    }

    if (request.method === "DELETE" && roomId) {
      delete this.rooms[roomId];
      await this.persistRooms();

      return json({ ok: true });
    }

    if (request.method === "DELETE") {
      this.rooms = {};
      await this.persistRooms();

      return json({ ok: true });
    }

    return json({ error: "Route index tidak ditemukan." }, 404);
  }

  private async persistRooms(): Promise<void> {
    await this.ctx.storage.put(INDEX_STORAGE_KEY, this.rooms);
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders() });
    }

    if (url.pathname.startsWith("/api/admin/")) {
      return handleAdminRequest(request, env);
    }

    if (request.method === "POST" && url.pathname === "/api/rooms") {
      return createRoom(request, env);
    }

    const roomId = getRoomIdFromPath(url.pathname);

    if (
      roomId &&
      (url.pathname.startsWith("/api/rooms/") ||
        url.pathname.startsWith("/ws/rooms/"))
    ) {
      return env.ROOMS.getByName(roomId).fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};

async function createRoom(request: Request, env: Env): Promise<Response> {
  const body = (await request
    .json()
    .catch(() => null)) as CreateRoomRequest | null;

  if (!isGame(body?.game)) {
    return json({ error: "Data permainan tidak valid." }, 400);
  }

  const roomId = createRoomId();
  const url = new URL(request.url);
  const initRequest = new Request(`${url.origin}/api/rooms/${roomId}/init`, {
    body: JSON.stringify({ game: body.game }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  const roomResponse = await env.ROOMS.getByName(roomId).fetch(initRequest);

  if (!roomResponse.ok) {
    return roomResponse;
  }

  const state = (await roomResponse.json()) as RoomState;

  return json(
    {
      roomId,
      state,
      url: `${url.origin}/r/${roomId}`,
    },
    201,
  );
}

async function handleAdminRequest(
  request: Request,
  env: Env,
): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "POST" && url.pathname === "/api/admin/login") {
    return handleAdminLogin(request, env);
  }

  if (request.method === "POST" && url.pathname === "/api/admin/logout") {
    return json({ ok: true }, 200, {
      "Set-Cookie": createExpiredCookie(),
    });
  }

  const adminEmail = await getAdminEmail(request, env);

  if (!adminEmail) {
    return json({ error: "Admin belum login." }, 401);
  }

  if (request.method === "GET" && url.pathname === "/api/admin/session") {
    return json({ email: adminEmail, ok: true });
  }

  if (request.method === "GET" && url.pathname === "/api/admin/rooms") {
    return getRoomIndex(env).fetch(request);
  }

  const roomId = getAdminRoomIdFromPath(url.pathname);

  if (request.method === "DELETE" && roomId) {
    await env.ROOMS.getByName(roomId).fetch(
      new Request(`${url.origin}/api/rooms/${roomId}/admin-delete`, {
        method: "DELETE",
      }),
    );

    return getRoomIndex(env).fetch(
      new Request(`${url.origin}/api/admin/rooms/${roomId}`, {
        method: "DELETE",
      }),
    );
  }

  if (request.method === "DELETE" && url.pathname === "/api/admin/rooms") {
    const listResponse = await getRoomIndex(env).fetch(request);
    const body = (await listResponse.json()) as { rooms?: RoomSummary[] };
    const rooms = body.rooms ?? [];

    await Promise.all(
      rooms.map((room) =>
        env.ROOMS.getByName(room.roomId).fetch(
          new Request(`${url.origin}/api/rooms/${room.roomId}/admin-delete`, {
            method: "DELETE",
          }),
        ),
      ),
    );

    await getRoomIndex(env).fetch(
      new Request(`${url.origin}/api/admin/rooms`, {
        method: "DELETE",
      }),
    );

    return json({ deleted: rooms.length, ok: true });
  }

  return json({ error: "Route admin tidak ditemukan." }, 404);
}

async function handleAdminLogin(request: Request, env: Env): Promise<Response> {
  const body = (await request
    .json()
    .catch(() => null)) as AdminLoginRequest | null;
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const passwordHash = await sha256Hex(password);

  if (
    email !== env.ADMIN_EMAIL.toLowerCase() ||
    passwordHash !== env.ADMIN_PASSWORD_HASH
  ) {
    return json({ error: "Email atau password admin salah." }, 401);
  }

  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const token = await createSessionToken(email, expiresAt, env);

  return json(
    {
      email,
      ok: true,
    },
    200,
    {
      "Set-Cookie": createSessionCookie(token, expiresAt, request),
    },
  );
}

async function getAdminEmail(
  request: Request,
  env: Env,
): Promise<string | null> {
  const token = getCookie(request, ADMIN_COOKIE);

  if (!token) {
    return null;
  }

  const [expiresAtValue, signature] = token.split(".");
  const expiresAt = Number(expiresAtValue);

  if (!signature || !Number.isFinite(expiresAt)) {
    return null;
  }

  if (expiresAt < Math.floor(Date.now() / 1000)) {
    return null;
  }

  const expectedToken = await createSessionToken(
    env.ADMIN_EMAIL,
    expiresAt,
    env,
  );

  return expectedToken === token ? env.ADMIN_EMAIL : null;
}

async function createSessionToken(
  email: string,
  expiresAt: number,
  env: Env,
): Promise<string> {
  const payload = `${email.toLowerCase()}:${expiresAt}`;
  const signature = await hmacHex(payload, env.ADMIN_SESSION_SECRET);

  return `${expiresAt}.${signature}`;
}

async function hmacHex(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );

  return toHex(signature);
}

async function sha256Hex(payload: string): Promise<string> {
  return toHex(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)),
  );
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function updateRoomIndex(env: Env, state: RoomState): Promise<void> {
  await getRoomIndex(env).fetch(
    new Request("https://internal.local/api/admin/rooms", {
      body: JSON.stringify({ state }),
      headers: { "Content-Type": "application/json" },
      method: "POST",
    }),
  );
}

function getRoomIndex(env: Env): DurableObjectStub {
  return env.INDEX.getByName(INDEX_NAME);
}

function getRoomIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/(?:api|ws)\/rooms\/([^/]+)/);
  const roomId = match?.[1]?.toUpperCase();

  return roomId && ROOM_ID_PATTERN.test(roomId) ? roomId : null;
}

function getAdminRoomIdFromPath(pathname: string): string | null {
  const match = pathname.match(/^\/api\/admin\/rooms\/([^/]+)/);
  const roomId = match?.[1]?.toUpperCase();

  return roomId && ROOM_ID_PATTERN.test(roomId) ? roomId : null;
}

function getRoomIdFromRequest(request: Request): string {
  const roomId = getRoomIdFromPath(new URL(request.url).pathname);

  if (!roomId) {
    throw new Error("Room ID tidak valid.");
  }

  return roomId;
}

function createRoomId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);

  return Array.from(bytes, (byte) =>
    (byte % 36).toString(36).toUpperCase(),
  ).join("");
}

function isGame(value: unknown): value is Game {
  if (!value || typeof value !== "object") {
    return false;
  }

  const game = value as Partial<Game>;

  return (
    typeof game.id === "string" &&
    typeof game.name === "string" &&
    Array.isArray(game.players) &&
    Array.isArray(game.scores)
  );
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
}

function createSessionCookie(
  token: string,
  expiresAt: number,
  request: Request,
): string {
  const attributes = [
    `${ADMIN_COOKIE}=${encodeURIComponent(token)}`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    `Max-Age=${SESSION_TTL_SECONDS}`,
    `Expires=${new Date(expiresAt * 1000).toUTCString()}`,
  ];

  if (new URL(request.url).protocol === "https:") {
    attributes.push("Secure");
  }

  return attributes.join("; ");
}

function createExpiredCookie(): string {
  return [
    `${ADMIN_COOKIE}=`,
    "HttpOnly",
    "Path=/",
    "SameSite=Lax",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
    "Secure",
  ].join("; ");
}

function json(
  value: unknown,
  status = 200,
  extraHeaders: HeadersInit = {},
): Response {
  return Response.json(value, {
    headers: {
      ...corsHeaders(),
      ...extraHeaders,
    },
    status,
  });
}

function corsHeaders(): HeadersInit {
  return {
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
    "Access-Control-Allow-Origin": "*",
  };
}
