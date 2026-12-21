import { sign } from "@tsndr/cloudflare-worker-jwt";
import { beforeAll, describe, expect, test } from "vite-plus/test";
import { verifyCaptureToken } from "./capture-token";

const NOW = Math.floor(Date.now() / 1000);

// moripa-utils が署名する内容 (設計の 5.4 と同じ形)
const payload = {
    iss: "moripa-utils",
    aud: "moristagram-upload",
    sub: "f8b761ec-4a54-48eb-a040-c5604042bcc9",
    jti: "0b8f6f0e-6f3c-4b57-9d51-1f5b4c1c9a10",
    iat: NOW,
    exp: NOW + 900,
    server: "main",
    world: "world",
    pos: { x: 120, y: 64, z: -35 },
    // 統合版のプレイヤーの UUID はバージョンを持たない
    nearby: ["00000000-0000-0000-0009-01f2a3b4c5d6"],
};

const header = { typ: "moristagram-upload+jwt", kid: "key-1" };

const generateKey = async () => {
    const pair = await crypto.subtle.generateKey(
        { name: "ECDSA", namedCurve: "P-256" },
        true,
        ["sign", "verify"],
    );
    return {
        privateKey: pair.privateKey,
        jwk: await crypto.subtle.exportKey("jwk", pair.publicKey),
    };
};

let key: Awaited<ReturnType<typeof generateKey>>;
let jwks: { keys: (JsonWebKey & { kid: string })[] };

beforeAll(async () => {
    key = await generateKey();
    const other = await generateKey();
    jwks = {
        keys: [
            { ...other.jwk, kid: "key-0" },
            { ...key.jwk, kid: "key-1" },
        ],
    };
});

const signToken = (
    claims: Record<string, unknown> = {},
    headers: Record<string, unknown> = {},
) =>
    sign({ ...payload, ...claims }, key.privateKey, {
        algorithm: "ES256",
        header: { ...header, ...headers },
        noTimestamp: true,
    });

const verifyToken = (token: string) =>
    verifyCaptureToken(`Bearer ${token}`, jwks);

const invalid = { ok: false, error: "invalid_token" };

describe("verifyCaptureToken", () => {
    test("kid の一致する鍵で署名されたトークンを読む", async () => {
        expect(await verifyToken(await signToken())).toEqual({
            ok: true,
            token: {
                sub: payload.sub,
                jti: payload.jti,
                iat: payload.iat,
                server: "main",
                world: "world",
                pos: payload.pos,
                nearby: payload.nearby,
                // online の無い前の mod のトークンは、近くにいた人だけが同じサーバーにいたとみなす
                online: payload.nearby,
            },
        });
    });

    test("同じサーバーにいた人 (online) があれば、そのまま読む", async () => {
        const online = [
            ...payload.nearby,
            "389b1a68-f647-4dd0-a421-61b6c22fdebe",
        ];
        expect(await verifyToken(await signToken({ online }))).toMatchObject({
            ok: true,
            token: { nearby: payload.nearby, online },
        });
    });

    test("期限切れは 30 秒まで許し、それを過ぎたら token_expired にする", async () => {
        const within = await signToken({ exp: NOW - 10 });
        expect(await verifyToken(within)).toMatchObject({ ok: true });
        const expired = await signToken({ exp: NOW - 60 });
        expect(await verifyToken(expired)).toEqual({
            ok: false,
            error: "token_expired",
        });
    });

    test("中身を書き換えたトークンは、期限が切れていても invalid_token にする", async () => {
        const [head, , signature] = (await signToken()).split(".");
        for (const exp of [NOW + 900, NOW - 900]) {
            const body = btoa(
                JSON.stringify({ ...payload, exp, server: "res" }),
            )
                .replaceAll("+", "-")
                .replaceAll("/", "_")
                .replaceAll("=", "");
            expect(await verifyToken(`${head}.${body}.${signature}`)).toEqual(
                invalid,
            );
        }
    });

    test.each([
        ["知らない kid", {}, { kid: "key-9" }],
        ["別の鍵の kid", {}, { kid: "key-0" }],
        ["kid が無い", {}, { kid: undefined }],
        ["typ が違う", {}, { typ: "JWT" }],
        ["iss が違う", { iss: "someone" }, {}],
        ["aud が違う", { aud: "someone" }, {}],
        ["exp が無い", { exp: undefined }, {}],
        ["jti が UUID でない", { jti: "../secret" }, {}],
        ["sub が大文字", { sub: payload.sub.toUpperCase() }, {}],
        ["server を知らない", { server: "creative" }, {}],
        ["座標が整数でない", { pos: { x: 0.5, y: 0, z: 0 } }, {}],
        ["nearby が無い", { nearby: undefined }, {}],
        ["online に UUID でない値がある", { online: ["someone"] }, {}],
        [
            "online が 100 人を超える",
            {
                online: Array.from(
                    { length: 101 },
                    (_, i) =>
                        `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
                ),
            },
            {},
        ],
    ])("%s トークンは断る", async (_, claims, headers) => {
        expect(await verifyToken(await signToken(claims, headers))).toEqual(
            invalid,
        );
    });

    test("トークンの形でない Authorization は断る", async () => {
        for (const value of [null, "", "Bearer", "Bearer a.b.c", "Basic abc"]) {
            expect(await verifyCaptureToken(value, jwks)).toEqual(invalid);
        }
    });
});
