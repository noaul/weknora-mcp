import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { exportJWK, generateKeyPair, importJWK, SignJWT, type JWK, type CryptoKey } from "jose";
import { z } from "zod";

import { atomicRename } from "./atomic-rename.js";

import type { FileAdminUserStore, LoginThrottle } from "./admin-users.js";
import type { KnowledgePolicyActor } from "./knowledge-policy.js";
import { authorizePage, errorPage } from "./login-page.js";
import {
  clientRecordSchema,
  detectOAuthProvider,
  generateClientSecret,
  hashClientSecret,
  isPublicOAuthClient,
  MCP_OAUTH_SCOPE,
  OAuthClientError,
  oauthEndpoints,
  validateOAuthRedirectUri,
  type ClientAuthMethod,
  type FileOAuthClientStore,
  type OAuthClientRecord,
  type OAuthProvider,
  REFRESH_IDLE_MS,
} from "./oauth-clients.js";
import { SlidingWindowLimiter } from "./rate-limit.js";

export const ACCESS_TOKEN_TTL_SECONDS = 600;
const CODE_TTL_MS = 60_000;
const AUTHORIZE_FORM_TTL_MS = 15 * 60_000;
const PENDING_DCR_TTL_MS = 30 * 60_000;
const MAX_PENDING_CODES = 256;
const MAX_PENDING_DCR_CLIENTS = 256;
const DCR_RATE_LIMIT_PER_MINUTE = 30;
const SIGNING_ALG = "ES256";
const SUPPORTED_AUTH_METHODS = ["none", "client_secret_post", "client_secret_basic"] as const;
const SUPPORTED_GRANT_TYPES = new Set(["authorization_code", "refresh_token"]);
/** Scopes granted when requested; weknora:mcp is always granted. */
const OPTIONAL_SCOPES = new Set(["openid", "offline_access"]);

export interface SigningKey {
  kid: string;
  privateKey: CryptoKey;
  publicJwk: JWK;
}

const storedKeySchema = z.object({
  kid: z.string().min(1),
  privateJwk: z.record(z.string(), z.unknown()),
  publicJwk: z.record(z.string(), z.unknown()),
});

/** Loads the token signing key, generating and persisting it on first start. */
export async function loadOrCreateSigningKey(file: string): Promise<SigningKey> {
  let stored: z.infer<typeof storedKeySchema>;
  try {
    stored = storedKeySchema.parse(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) {
      throw error;
    }
    const { privateKey, publicKey } = await generateKeyPair(SIGNING_ALG, { extractable: true });
    stored = {
      kid: randomUUID(),
      privateJwk: await exportJWK(privateKey),
      publicJwk: await exportJWK(publicKey),
    };
    await mkdir(dirname(file), { recursive: true, mode: 0o750 });
    await writeFile(`${file}.tmp`, `${JSON.stringify(stored)}\n`, { mode: 0o600 });
    await atomicRename(`${file}.tmp`, file);
  }
  return {
    kid: stored.kid,
    privateKey: (await importJWK(stored.privateJwk as JWK, SIGNING_ALG)) as CryptoKey,
    publicJwk: { ...(stored.publicJwk as JWK), kid: stored.kid, alg: SIGNING_ALG, use: "sig" },
  };
}

interface AuthorizationRequest {
  clientId: string;
  redirectUri: string;
  scope: string;
  state?: string;
  nonce?: string;
  codeChallenge: string;
  issuedAt: number;
}

interface PendingCode {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
  subject: string;
  nonce?: string;
  expiresAt: number;
}

interface PendingDynamicClient {
  record: OAuthClientRecord;
  provider: OAuthProvider;
  expiresAt: number;
}

export interface AuthorizedDynamicClientInfo {
  clientId: string;
  label: string;
  provider: OAuthProvider;
  redirectUris: string[];
  tokenEndpointAuthMethod: ClientAuthMethod;
  grantedCapabilities?: Array<
    "knowledge.read" | "conversation.use" | "knowledge.write" | "agents.read"
  >;
}

export interface OAuthServerOptions {
  issuer: string;
  /** The protected MCP resource; the audience of every access token. */
  resource: string;
  clients: FileOAuthClientStore;
  users: FileAdminUserStore;
  throttle: LoginThrottle;
  signingKey: SigningKey;
  /** Secret for tamper-proof authorize forms. */
  formSecret: Buffer;
  /** Display name of a client, e.g. its console label. */
  clientLabel?: (clientId: string) => Promise<string | undefined>;
  /** Invoked when a pending dynamically registered client is approved by an administrator. */
  onClientAuthorized?: (
    client: AuthorizedDynamicClientInfo,
    actor: KnowledgePolicyActor,
  ) => Promise<void>;
  now?: () => number;
}

const authorizeQuerySchema = z.object({
  response_type: z.string().optional(),
  client_id: z.string().max(200).optional(),
  redirect_uri: z.string().max(2_048).optional(),
  scope: z.string().max(1_000).optional(),
  state: z.string().max(2_048).optional(),
  nonce: z.string().max(2_048).optional(),
  code_challenge: z.string().optional(),
  code_challenge_method: z.string().optional(),
  prompt: z.string().optional(),
  resource: z.string().max(2_048).optional(),
});

const authorizeFormSchema = z.object({
  request: z.string().min(1).max(16_384),
  decision: z.enum(["allow", "deny"]).default("allow"),
  username: z.string().max(100).default(""),
  password: z.string().max(256).default(""),
  cap_conversation_use: z.string().optional(),
  cap_knowledge_write: z.string().optional(),
  cap_agents_read: z.string().optional(),
});

function grantedScope(requested: string | undefined): string {
  const scopes = new Set([MCP_OAUTH_SCOPE]);
  for (const scope of (requested ?? "").split(/\s+/)) {
    if (OPTIONAL_SCOPES.has(scope)) scopes.add(scope);
  }
  return [...scopes].join(" ");
}

function s256(verifier: string): string {
  return createHash("sha256").update(verifier).digest("base64url");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function redirectWith(redirectUri: string, params: Record<string, string | undefined>): string {
  const url = new URL(redirectUri);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) url.searchParams.set(key, value);
  }
  return url.toString();
}

/** CSP for pages whose form may redirect to the client's callback. */
function formCsp(redirectUri?: string): string {
  const target = redirectUri ? ` ${new URL(redirectUri).origin}` : "";
  return `default-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'${target}; object-src 'none'`;
}

function formString(body: unknown, key: string): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

function setOAuthCors(reply: FastifyReply, methods = "GET, POST, OPTIONS"): FastifyReply {
  return reply
    .header("Access-Control-Allow-Origin", "*")
    .header("Access-Control-Allow-Methods", methods)
    .header("Access-Control-Allow-Headers", "Authorization, Content-Type, MCP-Protocol-Version")
    .header("Access-Control-Max-Age", "86400");
}

function dynamicClientPrefix(provider: OAuthProvider): string {
  switch (provider) {
    case "ChatGPT":
      return "chatgpt-dcr";
    case "Claude":
      return "claude-dcr";
    case "Gemini":
      return "gemini-dcr";
    default:
      return "oauth-dcr";
  }
}

function defaultDynamicLabel(provider: OAuthProvider, redirectUri: string): string {
  const host = new URL(redirectUri).host;
  return provider === "OAuth" ? `OAuth (${host})` : `${provider} (${host})`;
}

/**
 * Embedded OAuth 2.1 authorization server for the MCP clients. It keeps the
 * Keycloak realm's issuer and endpoint paths while supporting RFC 7591 Dynamic
 * Client Registration and public PKCE S256 clients for zero-secret login.
 */
export function registerOAuthServer(app: FastifyInstance, options: OAuthServerOptions): void {
  const endpoints = oauthEndpoints(options.issuer);
  const issuerPath = new URL(endpoints.issuer).pathname.replace(/\/$/, "");
  const issuerOrigin = new URL(endpoints.issuer).origin;
  const now = options.now ?? Date.now;
  const codes = new Map<string, PendingCode>();
  const pendingClients = new Map<string, PendingDynamicClient>();
  const dcrLimiter = new SlidingWindowLimiter(DCR_RATE_LIMIT_PER_MINUTE, 60_000);

  function prunePendingClients(): void {
    const current = now();
    for (const [id, entry] of pendingClients) {
      if (entry.expiresAt <= current) pendingClients.delete(id);
    }
  }

  async function resolveClient(
    clientId: string,
  ): Promise<{ client: OAuthClientRecord; pending?: PendingDynamicClient } | undefined> {
    const persisted = await options.clients.getClient(clientId);
    if (persisted) return { client: persisted };
    prunePendingClients();
    const pending = pendingClients.get(clientId);
    return pending ? { client: pending.record, pending } : undefined;
  }

  const metadata = {
    issuer: endpoints.issuer,
    authorization_endpoint: endpoints.authorizationEndpoint,
    token_endpoint: endpoints.tokenEndpoint,
    registration_endpoint: endpoints.registrationEndpoint,
    jwks_uri: endpoints.jwksUri,
    revocation_endpoint: endpoints.revocationEndpoint,
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: [...SUPPORTED_AUTH_METHODS],
    revocation_endpoint_auth_methods_supported: [...SUPPORTED_AUTH_METHODS],
    scopes_supported: [MCP_OAUTH_SCOPE, ...OPTIONAL_SCOPES],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: [SIGNING_ALG],
    authorization_response_iss_parameter_supported: true,
  };

  const discoveryPaths = new Set([
    "/.well-known/oauth-authorization-server",
    "/.well-known/openid-configuration",
    `/.well-known/oauth-authorization-server${issuerPath}`,
    `/.well-known/openid-configuration${issuerPath}`,
    `${issuerPath}/.well-known/oauth-authorization-server`,
    `${issuerPath}/.well-known/openid-configuration`,
  ]);

  for (const path of discoveryPaths) {
    app.options(path, async (_request, reply) => setOAuthCors(reply, "GET, OPTIONS").code(204).send());
    app.get(path, async (_request, reply) => setOAuthCors(reply, "GET, OPTIONS").send(metadata));
  }

  const certsPath = `${issuerPath}/protocol/openid-connect/certs`;
  app.options(certsPath, async (_request, reply) => setOAuthCors(reply, "GET, OPTIONS").code(204).send());
  app.get(certsPath, async (_request, reply) =>
    setOAuthCors(reply, "GET, OPTIONS")
      .header("Cache-Control", "public, max-age=300")
      .send({ keys: [options.signingKey.publicJwk] }),
  );

  // --- RFC 7591 dynamic client registration ------------------------------

  async function handleRegistration(request: FastifyRequest, reply: FastifyReply) {
    setOAuthCors(reply, "POST, OPTIONS");
    const rate = dcrLimiter.consume(request.ip, now());
    if (!rate.allowed) {
      reply.header("Retry-After", Math.max(1, Math.ceil((rate.retryAfterMs ?? 1_000) / 1_000)));
      return reply.code(429).send({
        error: "temporarily_unavailable",
        error_description: "Too many client registration requests",
      });
    }

    if (!request.body || typeof request.body !== "object" || Array.isArray(request.body)) {
      return reply.code(400).send({
        error: "invalid_client_metadata",
        error_description: "Registration body must be a JSON object",
      });
    }
    const body = request.body as Record<string, unknown>;

    if (
      !Array.isArray(body.redirect_uris) ||
      body.redirect_uris.length === 0 ||
      body.redirect_uris.length > 20 ||
      !body.redirect_uris.every((entry): entry is string => typeof entry === "string")
    ) {
      return reply.code(400).send({
        error: "invalid_redirect_uri",
        error_description: "redirect_uris must be a non-empty array of exact callback URLs",
      });
    }
    let redirectUris: string[];
    try {
      redirectUris = [
        ...new Set(
          body.redirect_uris.map((uri) => validateOAuthRedirectUri(uri, { allowLoopback: true })),
        ),
      ];
    } catch (error) {
      return reply.code(400).send({
        error: "invalid_redirect_uri",
        error_description:
          error instanceof OAuthClientError ? error.message : "Invalid redirect URI",
      });
    }

    if (body.client_name !== undefined && (typeof body.client_name !== "string" || body.client_name.length > 200)) {
      return reply.code(400).send({
        error: "invalid_client_metadata",
        error_description: "client_name must be a string up to 200 characters",
      });
    }
    const rawName = typeof body.client_name === "string" ? body.client_name.trim() : "";

    const rawAuthMethod = body.token_endpoint_auth_method;
    if (
      rawAuthMethod !== undefined &&
      (typeof rawAuthMethod !== "string" ||
        !(SUPPORTED_AUTH_METHODS as readonly string[]).includes(rawAuthMethod))
    ) {
      return reply.code(400).send({
        error: "invalid_client_metadata",
        error_description:
          "Supported token_endpoint_auth_method values are none, client_secret_post, and client_secret_basic",
      });
    }
    // RFC 7591 Section 2 defaults omitted token_endpoint_auth_method to client_secret_basic.
    const requestedAuthMethod = (rawAuthMethod as (typeof SUPPORTED_AUTH_METHODS)[number] | undefined) ?? "client_secret_basic";

    let grantTypes = ["authorization_code", "refresh_token"];
    if (body.grant_types !== undefined) {
      if (
        !Array.isArray(body.grant_types) ||
        body.grant_types.length === 0 ||
        !body.grant_types.every(
          (entry): entry is string => typeof entry === "string" && SUPPORTED_GRANT_TYPES.has(entry),
        ) ||
        !body.grant_types.includes("authorization_code")
      ) {
        return reply.code(400).send({
          error: "invalid_client_metadata",
          error_description: "grant_types must include authorization_code and only supported grants",
        });
      }
      grantTypes = [...new Set(body.grant_types)];
    }

    let responseTypes = ["code"];
    if (body.response_types !== undefined) {
      if (
        !Array.isArray(body.response_types) ||
        body.response_types.length === 0 ||
        !body.response_types.every((entry) => entry === "code")
      ) {
        return reply.code(400).send({
          error: "invalid_client_metadata",
          error_description: "Only the code response_type is supported",
        });
      }
      responseTypes = ["code"];
    }

    if (body.scope !== undefined && (typeof body.scope !== "string" || body.scope.length > 1_000)) {
      return reply.code(400).send({
        error: "invalid_client_metadata",
        error_description: "Invalid scope metadata",
      });
    }
    const scope = grantedScope(typeof body.scope === "string" ? body.scope : undefined);

    const provider = detectOAuthProvider({ redirectUris, clientName: rawName });
    const label = (rawName || defaultDynamicLabel(provider, redirectUris[0]!)).slice(0, 60);
    const clientId = `${dynamicClientPrefix(provider)}-${randomBytes(6).toString("hex")}`;
    const issuedAtMs = now();
    const clientSecret = requestedAuthMethod === "none" ? undefined : generateClientSecret();

    const record = clientRecordSchema.parse({
      clientId,
      label,
      ...(clientSecret
        ? {
            secretSha256: hashClientSecret(clientSecret),
            tokenEndpointAuthMethod: "client_secret" as const,
          }
        : {
            tokenEndpointAuthMethod: "none" as const,
          }),
      dynamic: true,
      enabled: true,
      redirectUris,
      createdAt: new Date(issuedAtMs).toISOString(),
    });

    prunePendingClients();
    while (pendingClients.size >= MAX_PENDING_DCR_CLIENTS) {
      const oldest = pendingClients.keys().next().value;
      if (typeof oldest !== "string") break;
      pendingClients.delete(oldest);
    }
    pendingClients.set(clientId, {
      record,
      provider,
      expiresAt: issuedAtMs + PENDING_DCR_TTL_MS,
    });

    return reply
      .code(201)
      .header("Cache-Control", "no-store")
      .header("Pragma", "no-cache")
      .send({
        client_id: clientId,
        client_id_issued_at: Math.floor(issuedAtMs / 1_000),
        ...(clientSecret
          ? {
              client_secret: clientSecret,
              client_secret_expires_at: 0,
            }
          : {}),
        client_name: label,
        redirect_uris: redirectUris,
        grant_types: grantTypes,
        response_types: responseTypes,
        token_endpoint_auth_method: requestedAuthMethod,
        scope,
      });
  }

  for (const regPath of [
    `${issuerPath}/register`,
    `${issuerPath}/protocol/openid-connect/registrations`,
  ]) {
    app.options(regPath, async (_request, reply) => setOAuthCors(reply, "POST, OPTIONS").code(204).send());
    app.post(regPath, handleRegistration);
  }

  // --- authorization endpoint -------------------------------------------

  function signRequest(request: AuthorizationRequest): string {
    const payload = Buffer.from(JSON.stringify(request)).toString("base64url");
    const mac = createHmac("sha256", options.formSecret).update(payload).digest("base64url");
    return `${payload}.${mac}`;
  }

  function openRequest(value: string): AuthorizationRequest | undefined {
    const [payload, mac] = value.split(".");
    if (!payload || !mac) return undefined;
    const expected = createHmac("sha256", options.formSecret).update(payload).digest("base64url");
    if (!safeEqual(expected, mac)) return undefined;
    const request = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AuthorizationRequest;
    if (request.issuedAt + AUTHORIZE_FORM_TTL_MS < now()) return undefined;
    return request;
  }

  async function sendError(reply: FastifyReply, status: number, message: string) {
    return reply
      .code(status)
      .header("Content-Security-Policy", formCsp())
      .type("text/html; charset=utf-8")
      .send(errorPage(message));
  }

  async function renderAuthorize(
    reply: FastifyReply,
    request: AuthorizationRequest,
    client: OAuthClientRecord,
    extra: { username?: string; error?: string; status?: number; isDynamic?: boolean } = {},
  ) {
    const label = (await options.clientLabel?.(client.clientId)) || client.label || client.clientId;
    const targetUrl = new URL(request.redirectUri);
    const isLoopback =
      targetUrl.protocol === "http:" &&
      (targetUrl.hostname === "127.0.0.1" ||
        targetUrl.hostname === "localhost" ||
        targetUrl.hostname === "[::1]");
    return reply
      .code(extra.status ?? 200)
      .header("Content-Security-Policy", formCsp(request.redirectUri))
      // With no-referrer, browsers send "Origin: null" when the form is submitted;
      // same-origin still sends no referrer to the client's callback.
      .header("Referrer-Policy", "same-origin")
      .type("text/html; charset=utf-8")
      .send(
        authorizePage({
          action: endpoints.authorizationEndpoint,
          request: signRequest(request),
          clientLabel: label,
          redirectHost: targetUrl.host,
          redirectUri: request.redirectUri,
          isLoopback,
          isDynamic: extra.isDynamic ?? Boolean(client.dynamic),
          username: extra.username,
          error: extra.error,
        }),
      );
  }

  app.get(`${issuerPath}/protocol/openid-connect/auth`, async (request, reply) => {
    const query = authorizeQuerySchema.safeParse(request.query);
    if (!query.success || !query.data.client_id || !query.data.redirect_uri) {
      return sendError(reply, 400, "授权请求缺少 client_id 或 redirect_uri。");
    }
    const params = query.data;
    const resolved = await resolveClient(params.client_id!);
    const client = resolved?.client;
    if (!client || !client.enabled) {
      return sendError(reply, 400, "该 OAuth 客户端不存在或已停用。");
    }
    if (!client.redirectUris.includes(params.redirect_uri!)) {
      return sendError(reply, 400, "回调地址与该 OAuth 客户端登记的地址不一致。");
    }
    // From here on errors go back to the verified callback.
    const fail = (error: string, description: string) =>
      reply.redirect(
        redirectWith(params.redirect_uri!, {
          error,
          error_description: description,
          state: params.state,
          iss: endpoints.issuer,
        }),
      );
    if (params.resource !== undefined && params.resource !== options.resource) {
      return fail("invalid_target", "Only the configured MCP resource is supported");
    }
    if (params.response_type !== "code") {
      return fail("unsupported_response_type", "Only the authorization code flow is supported");
    }
    if (!params.code_challenge || params.code_challenge_method !== "S256") {
      return fail("invalid_request", "PKCE with S256 is required");
    }
    if (!/^[A-Za-z0-9_-]{43,128}$/.test(params.code_challenge)) {
      return fail("invalid_request", "Invalid code_challenge");
    }
    if (params.prompt?.split(/\s+/).includes("none")) {
      return fail("login_required", "Interactive login is required");
    }
    return renderAuthorize(
      reply,
      {
        clientId: client.clientId,
        redirectUri: params.redirect_uri!,
        scope: grantedScope(params.scope),
        state: params.state,
        nonce: params.nonce,
        codeChallenge: params.code_challenge,
        issuedAt: now(),
      },
      client,
      { isDynamic: Boolean(resolved?.pending) },
    );
  });

  app.post(`${issuerPath}/protocol/openid-connect/auth`, async (request, reply) => {
    // The form requires the password, so an opaque ("null") origin is harmless.
    const origin = request.headers.origin;
    if (origin && origin !== "null" && origin !== issuerOrigin) {
      return sendError(reply, 403, "请求来源不受信任。");
    }
    const form = authorizeFormSchema.safeParse(request.body);
    const authorization = form.success ? openRequest(form.data.request) : undefined;
    if (!form.success || !authorization) {
      return sendError(reply, 400, "授权页面已过期，请返回应用重新发起连接。");
    }
    const resolved = await resolveClient(authorization.clientId);
    let client = resolved?.client;
    if (!client || !client.enabled || !client.redirectUris.includes(authorization.redirectUri)) {
      return sendError(reply, 400, "该 OAuth 客户端不存在或已停用。");
    }
    if (form.data.decision === "deny") {
      if (resolved?.pending) pendingClients.delete(authorization.clientId);
      return reply.redirect(
        redirectWith(authorization.redirectUri, {
          error: "access_denied",
          error_description: "The resource owner denied the request",
          state: authorization.state,
          iss: endpoints.issuer,
        }),
      );
    }
    const ip = request.ip;
    const release = options.throttle.reserve(ip);
    if (!release) {
      return renderAuthorize(reply, authorization, client, {
        username: form.data.username,
        error: "登录尝试过多，请稍后再试。",
        status: 429,
      });
    }
    const identity = await (async () => {
      try {
        const result = await options.users.verify(form.data.username, form.data.password);
        if (!result) options.throttle.fail(ip);
        return result;
      } finally {
        release();
      }
    })();
    if (!identity) {
      request.log.warn({ clientId: client.clientId }, "OAuth login failed");
      return renderAuthorize(reply, authorization, client, {
        username: form.data.username,
        error: "用户名或密码错误。",
        status: 401,
      });
    }
    options.throttle.reset(ip);

    if (resolved?.pending) {
      const grantedCapabilities: AuthorizedDynamicClientInfo["grantedCapabilities"] = [
        "knowledge.read",
      ];
      if (form.data.cap_conversation_use) grantedCapabilities.push("conversation.use");
      if (form.data.cap_knowledge_write) grantedCapabilities.push("knowledge.write");
      if (form.data.cap_agents_read) grantedCapabilities.push("agents.read");

      client = await options.clients.registerDynamicClient(resolved.pending.record);
      pendingClients.delete(client.clientId);
      await options.onClientAuthorized?.(
        {
          clientId: client.clientId,
          label: client.label,
          provider: resolved.pending.provider,
          redirectUris: client.redirectUris,
          tokenEndpointAuthMethod: isPublicOAuthClient(client) ? "none" : "client_secret",
          grantedCapabilities,
        },
        { subject: identity.subject, username: identity.username },
      );
    }

    for (const [key, pending] of codes) {
      if (pending.expiresAt <= now()) codes.delete(key);
    }
    while (codes.size >= MAX_PENDING_CODES) {
      const oldest = codes.keys().next().value;
      if (typeof oldest !== "string") break;
      codes.delete(oldest);
    }
    const code = randomBytes(32).toString("base64url");
    codes.set(code, {
      clientId: client.clientId,
      redirectUri: authorization.redirectUri,
      codeChallenge: authorization.codeChallenge,
      scope: authorization.scope,
      subject: identity.subject,
      nonce: authorization.nonce,
      expiresAt: now() + CODE_TTL_MS,
    });
    request.log.info({ clientId: client.clientId, username: identity.username }, "OAuth authorization granted");
    return reply.redirect(
      redirectWith(authorization.redirectUri, {
        code,
        state: authorization.state,
        iss: endpoints.issuer,
      }),
    );
  });

  // --- token & revocation endpoints --------------------------------------

  async function oauthError(
    reply: FastifyReply,
    status: number,
    error: string,
    description: string,
  ) {
    setOAuthCors(reply, "POST, OPTIONS");
    if (status === 401) reply.header("WWW-Authenticate", 'Basic realm="weknora"');
    return reply.code(status).header("Pragma", "no-cache").send({ error, error_description: description });
  }

  /** Client authentication with none (public PKCE), client_secret_basic, or client_secret_post. */
  async function authenticateClient(request: FastifyRequest): Promise<OAuthClientRecord | undefined> {
    let clientId = formString(request.body, "client_id");
    let secret = formString(request.body, "client_secret");
    const header = request.headers.authorization;
    if (header?.startsWith("Basic ")) {
      const decoded = Buffer.from(header.slice(6).trim(), "base64").toString("utf8");
      const separator = decoded.indexOf(":");
      if (separator < 0) return undefined;
      try {
        const basicId = decodeURIComponent(decoded.slice(0, separator).replace(/\+/g, " "));
        if (clientId && clientId !== basicId) return undefined;
        clientId = basicId;
        secret = decodeURIComponent(decoded.slice(separator + 1).replace(/\+/g, " "));
      } catch {
        return undefined;
      }
    }
    if (!clientId) return undefined;
    if (!secret) {
      return options.clients.authenticatePublicClient(clientId);
    }
    return options.clients.authenticateClient(clientId, secret);
  }

  async function accessToken(clientId: string, subject: string, scope: string, grantId: string) {
    const issuedAt = Math.floor(now() / 1_000);
    return new SignJWT({ scope, azp: clientId, client_id: clientId, sid: grantId })
      .setProtectedHeader({ alg: SIGNING_ALG, kid: options.signingKey.kid, typ: "JWT" })
      .setIssuer(endpoints.issuer)
      .setSubject(subject)
      .setAudience(options.resource)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ACCESS_TOKEN_TTL_SECONDS)
      .setJti(randomUUID())
      .sign(options.signingKey.privateKey);
  }

  async function idToken(clientId: string, subject: string, nonce?: string) {
    const issuedAt = Math.floor(now() / 1_000);
    return new SignJWT({ azp: clientId, ...(nonce ? { nonce } : {}) })
      .setProtectedHeader({ alg: SIGNING_ALG, kid: options.signingKey.kid, typ: "JWT" })
      .setIssuer(endpoints.issuer)
      .setSubject(subject)
      .setAudience(clientId)
      .setIssuedAt(issuedAt)
      .setExpirationTime(issuedAt + ACCESS_TOKEN_TTL_SECONDS)
      .sign(options.signingKey.privateKey);
  }

  const tokenPath = `${issuerPath}/protocol/openid-connect/token`;
  app.options(tokenPath, async (_request, reply) => setOAuthCors(reply, "POST, OPTIONS").code(204).send());
  app.post(tokenPath, async (request, reply) => {
    setOAuthCors(reply, "POST, OPTIONS");
    const client = await authenticateClient(request);
    if (!client) return oauthError(reply, 401, "invalid_client", "Client authentication failed");
    const resource = (request.body as Record<string, unknown> | undefined)?.resource;
    if (resource !== undefined && resource !== options.resource) {
      return oauthError(reply, 400, "invalid_target", "Only the configured MCP resource is supported");
    }
    const grantType = formString(request.body, "grant_type");

    if (grantType === "authorization_code") {
      const code = formString(request.body, "code") ?? "";
      const pending = codes.get(code);
      codes.delete(code);
      if (!pending || pending.expiresAt <= now() || pending.clientId !== client.clientId) {
        return oauthError(reply, 400, "invalid_grant", "Authorization code is invalid or expired");
      }
      if (formString(request.body, "redirect_uri") !== pending.redirectUri) {
        return oauthError(reply, 400, "invalid_grant", "redirect_uri does not match");
      }
      const verifier = formString(request.body, "code_verifier") ?? "";
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || !safeEqual(s256(verifier), pending.codeChallenge)) {
        return oauthError(reply, 400, "invalid_grant", "PKCE verification failed");
      }
      const { grant, refreshToken } = await options.clients.createGrant({
        clientId: client.clientId,
        subject: pending.subject,
        scope: pending.scope,
      });
      const scopes = pending.scope.split(" ");
      return {
        access_token: await accessToken(client.clientId, pending.subject, pending.scope, grant.id),
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        refresh_token: refreshToken,
        refresh_expires_in: Math.floor(REFRESH_IDLE_MS / 1_000),
        scope: pending.scope,
        ...(scopes.includes("openid")
          ? { id_token: await idToken(client.clientId, pending.subject, pending.nonce) }
          : {}),
      };
    }

    if (grantType === "refresh_token") {
      const grant = await options.clients.useRefreshToken(
        client.clientId,
        formString(request.body, "refresh_token") ?? "",
      );
      if (!grant) {
        return oauthError(reply, 400, "invalid_grant", "Refresh token is invalid or expired");
      }
      return {
        access_token: await accessToken(client.clientId, grant.subject, grant.scope, grant.id),
        token_type: "Bearer",
        expires_in: ACCESS_TOKEN_TTL_SECONDS,
        refresh_token: formString(request.body, "refresh_token"),
        refresh_expires_in: Math.floor(REFRESH_IDLE_MS / 1_000),
        scope: grant.scope,
      };
    }

    return oauthError(reply, 400, "unsupported_grant_type", "Unsupported grant_type");
  });

  const revokePath = `${issuerPath}/protocol/openid-connect/revoke`;
  app.options(revokePath, async (_request, reply) => setOAuthCors(reply, "POST, OPTIONS").code(204).send());
  app.post(revokePath, async (request, reply) => {
    setOAuthCors(reply, "POST, OPTIONS");
    const client = await authenticateClient(request);
    if (!client) return oauthError(reply, 401, "invalid_client", "Client authentication failed");
    const token = formString(request.body, "token");
    if (!token) return oauthError(reply, 400, "invalid_request", "token is required");
    // Access tokens are short-lived JWTs; revoking a refresh token ends the grant
    // and the gateway rejects its access tokens immediately.
    await options.clients.revokeRefreshToken(client.clientId, token);
    return reply.code(200).send();
  });
}
