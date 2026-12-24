export const prerender = false;

import type { APIRoute } from "astro";
import { prisma } from "../../../../../lib/prisma";
import { requireUser } from "../../../../../lib/api-helpers";
import {
    getRemoteLookupScopeStatus,
    lookupRemoteAccount,
    searchRemoteAccounts,
    type RemoteAccount,
} from "../../../../../lib/social/remote-accounts";
import { getOptedOutHandles, isOptedOut, packAccountHandle } from "../../../../../lib/packs/opt-out";
import { getEditablePack, getOwnerView } from "../../../../../lib/packs/revisions";
import { canonicalHandle, normalizeHandle, isValidHandle, parseHandle, toBridgedBlueskyHandle, MAX_HANDLE_LENGTH } from "../../../../../lib/social/handles";

export const GET: APIRoute = async ({ url, locals }) => {
    const { user, error: authError } = requireUser(locals);
    if (authError || !user) return authError!;

    try {
        const slug = url.pathname.split("/")[3];
        if (!slug) {
            return new Response(
                JSON.stringify({ error: "Slug is required" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        const pack = await prisma.starterPack.findFirst({
            where: { slug, deletedAt: null },
        });

        if (!pack) {
            return new Response(
                JSON.stringify({ error: "Starter pack not found" }),
                { status: 404, headers: { "Content-Type": "application/json" } }
            );
        }

        if (pack.createdById !== user.id) {
            return new Response(
                JSON.stringify({ error: "You can only manage your own starter packs" }),
                { status: 403, headers: { "Content-Type": "application/json" } }
            );
        }

        // Show the pending revision's accounts when one exists.
        const view = await getOwnerView(pack);

        const q = url.searchParams.get("q") || "";
        const page = parseInt(url.searchParams.get("page") || "1");
        const limit = 50;
        const skip = (page - 1) * limit;

        // Search LinkedProfiles
        const where: Record<string, unknown> = {};
        if (q) {
            // "@name" finds "name", and a full "@name@domain" finds the site
            // member behind it (acct is stored without the domain).
            const term = normalizeHandle(q);
            const full = parseHandle(term);
            where.OR = [
                { username: { contains: term, mode: "insensitive" } },
                { displayName: { contains: q, mode: "insensitive" } },
                { acct: { contains: term, mode: "insensitive" } },
                ...(full
                    ? [{
                        acct: { equals: full.username, mode: "insensitive" },
                        instanceDomain: { equals: full.domain, mode: "insensitive" },
                    }]
                    : []),
            ];
        }

        const [profiles, totalCount, packRows] = await Promise.all([
            prisma.linkedProfile.findMany({
                where,
                skip,
                take: limit,
                orderBy: [{ followersCount: "desc" }, { id: "asc" }],
            }),
            prisma.linkedProfile.count({ where }),
            // Always fetch everyone in this pack, for the list on the page
            prisma.starterPackAccount.findMany({
                where: { starterPackId: view.id },
                select: {
                    id: true,
                    handle: true,
                    displayName: true,
                    avatarUrl: true,
                    profileUrl: true,
                    linkedProfileId: true,
                    linkedProfile: { select: { acct: true, instanceDomain: true, displayName: true, avatarUrl: true } },
                },
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            }),
        ]);

        // Remote results for the query: an exact @user@instance lookup when
        // the query is a full handle, plus a partial-match search of the
        // caller's home instance otherwise. Returned separately so the UI
        // can offer to add them as handle-based accounts.
        const remoteAccounts: RemoteAccount[] = [];
        const exactRemote = await lookupRemoteAccount(q, user.id);
        if (exactRemote) remoteAccounts.push(exactRemote);
        else {
            // A bare Bluesky handle (alice.bsky.social) maps to its Bridgy
            // Fed account (alice.bsky.social@bsky.brid.gy).
            const bridged = toBridgedBlueskyHandle(q);
            const bridgedRemote = bridged ? await lookupRemoteAccount(bridged, user.id) : null;
            if (bridgedRemote) remoteAccounts.push(bridgedRemote);
            else remoteAccounts.push(...(await searchRemoteAccounts(q, user.id)));
        }

        const packAccounts = packRows.map((row) => ({
            id: row.id,
            linkedProfileId: row.linkedProfileId,
            handle: packAccountHandle(row) ?? row.handle ?? "",
            displayName: (row.linkedProfile ?? row).displayName,
            avatarUrl: (row.linkedProfile ?? row).avatarUrl,
            profileUrl: row.profileUrl,
        })).filter((a) => a.handle);

        const handleSet = new Set(packAccounts.map((a) => a.handle));
        for (const ra of remoteAccounts) {
            ra.inStarterPack = handleSet.has(canonicalHandle(normalizeHandle(ra.handle)));
        }

        // Annotate profiles with inStarterPack
        const existingSet = new Set(packRows.map((a) => a.linkedProfileId));

        // Hide accounts that opted out of starter packs.
        const optedOut = await getOptedOutHandles([
            ...profiles.map((p) => packAccountHandle({ linkedProfile: p })),
            ...remoteAccounts.map((ra) => ra.handle),
        ]);
        const isOut = (h: string | null) => !!h && optedOut.has(h.toLowerCase().replace(/^@/, ""));
        for (let i = remoteAccounts.length - 1; i >= 0; i--) {
            if (isOut(remoteAccounts[i].handle)) remoteAccounts.splice(i, 1);
        }

        const results = profiles
          .filter((p) => !isOut(packAccountHandle({ linkedProfile: p })))
          .map((p) => ({
            id: p.id,
            // The UI toggles on linkedProfileId + avatar; keep the raw
            // fields too for any other consumers.
            linkedProfileId: p.id,
            platform: p.platform,
            instanceDomain: p.instanceDomain,
            username: p.username,
            acct: p.acct,
            handle: p.acct.includes("@") ? p.acct : `${p.acct}@${p.instanceDomain}`,
            displayName: p.displayName,
            avatar: p.avatarUrl,
            avatarUrl: p.avatarUrl,
            profileUrl: p.profileUrl,
            followersCount: p.followersCount,
            isActive: p.isActive,
            inStarterPack: existingSet.has(p.id) || handleSet.has(packAccountHandle({ linkedProfile: p }) ?? ""),
        }));

        return new Response(
            JSON.stringify({
                accounts: results,
                packAccounts,
                remoteAccounts,
                totalCount,
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
                packAccountCount: view.numAccounts,
                scopeStatus: await getRemoteLookupScopeStatus(user.id),
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
        );
    } catch (error) {
        console.error("Error searching accounts for starter pack:", error);
        return new Response(
            JSON.stringify({ error: "Internal server error" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
};

export const POST: APIRoute = async ({ request, url, locals }) => {
    const session = locals.session;
    const user = locals.user;

    if (!session || !user) {
        return new Response(
            JSON.stringify({ error: "Authentication required" }),
            { status: 401, headers: { "Content-Type": "application/json" } }
        );
    }

    try {
        const pathSegments = url.pathname.split("/");
        const slug = pathSegments[3];

        if (!slug) {
            return new Response(
                JSON.stringify({ error: "Slug is required" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        const pack = await prisma.starterPack.findFirst({
            where: { slug, deletedAt: null },
        });

        if (!pack) {
            return new Response(
                JSON.stringify({ error: "Starter pack not found" }),
                { status: 404, headers: { "Content-Type": "application/json" } }
            );
        }

        if (pack.createdById !== user.id) {
            return new Response(
                JSON.stringify({ error: "You can only manage your own starter packs" }),
                { status: 403, headers: { "Content-Type": "application/json" } }
            );
        }

        // Edits to a live pack go to its revision so the published version
        // stays up until the changes are approved.
        const target = await getEditablePack(pack);

        const body = await request.json();
        const { linkedProfileId, handle, displayName, avatarUrl, profileUrl } = body;

        if (!linkedProfileId && !handle) {
            return new Response(
                JSON.stringify({ error: "linkedProfileId or handle is required" }),
                { status: 400, headers: { "Content-Type": "application/json" } }
            );
        }

        // Normalize and validate a handle-based account. Accepts
        // "@user@domain" or "user@domain"; stored lowercase without the leading @.
        let normalizedHandle: string | null = null;
        if (handle !== undefined && handle !== null) {
            if (typeof handle !== "string") {
                return new Response(
                    JSON.stringify({ error: "Handle must be a string" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }
            normalizedHandle = canonicalHandle(normalizeHandle(handle));
            if (!isValidHandle(normalizedHandle)) {
                return new Response(
                    JSON.stringify({ error: "Handle must be in the form user@domain" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }
            if (normalizedHandle.length > MAX_HANDLE_LENGTH) {
                return new Response(
                    JSON.stringify({ error: "Handle is too long" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }
        }

        // One person can be in the pack as a linked profile, as a handle (CSV
        // import, remote search), or both. Any of those counts as "in the
        // pack", so toggling removes them completely instead of adding a copy.
        const person = normalizedHandle ?? packAccountHandle({
            linkedProfile: await prisma.linkedProfile.findUnique({
                where: { id: linkedProfileId },
                select: { acct: true, instanceDomain: true },
            }),
        });
        const rows = await prisma.starterPackAccount.findMany({
            where: { starterPackId: target.id },
            select: {
                id: true,
                handle: true,
                linkedProfileId: true,
                linkedProfile: { select: { acct: true, instanceDomain: true } },
            },
        });
        const existingIds = rows
            .filter((row) =>
                (!normalizedHandle && row.linkedProfileId === linkedProfileId) ||
                (person !== null && packAccountHandle(row) === person))
            .map((row) => row.id);

        let inStarterPack: boolean;
        let change = 1;

        if (existingIds.length > 0) {
            const removed = await prisma.starterPackAccount.deleteMany({ where: { id: { in: existingIds } } });
            inStarterPack = false;
            change = -removed.count;
        } else if (normalizedHandle) {
            // Handle-based accounts let users add people who have no
            // LinkedProfile on this site (e.g. found via @user@domain lookup).
            if (await isOptedOut(normalizedHandle)) {
                return new Response(
                    JSON.stringify({ error: "This account has opted out of starter packs" }),
                    { status: 403, headers: { "Content-Type": "application/json" } }
                );
            }

            // Check max accounts limit
            const accountCount = await prisma.starterPackAccount.count({
                where: { starterPackId: target.id },
            });

            if (accountCount >= 150) {
                return new Response(
                    JSON.stringify({ error: "Maximum of 150 accounts per pack" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }

            await prisma.starterPackAccount.create({
                data: {
                    starterPackId: target.id,
                    handle: normalizedHandle,
                    createdById: user.id,
                    // Optional display metadata captured from the remote
                    // search/lookup result at add time, so the published
                    // pack page can render name/avatar instead of a bare
                    // handle. Display-only; the handle is the resolution key.
                    displayName: typeof displayName === "string" ? displayName.trim().slice(0, 200) || null : null,
                    avatarUrl: typeof avatarUrl === "string" ? avatarUrl.trim().slice(0, 500) || null : null,
                    profileUrl: typeof profileUrl === "string" ? profileUrl.trim().slice(0, 500) || null : null,
                },
            });
            inStarterPack = true;
        } else {
            // Check max accounts limit
            const accountCount = await prisma.starterPackAccount.count({
                where: { starterPackId: target.id },
            });

            if (accountCount >= 150) {
                return new Response(
                    JSON.stringify({ error: "Maximum of 150 accounts per pack" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }

            // Check account is discoverable
            const profile = await prisma.linkedProfile.findUnique({
                where: { id: linkedProfileId },
                select: { isActive: true, acct: true, instanceDomain: true },
            });

            if (!profile) {
                return new Response(
                    JSON.stringify({ error: "Linked profile not found" }),
                    { status: 404, headers: { "Content-Type": "application/json" } }
                );
            }

            if (await isOptedOut(packAccountHandle({ linkedProfile: profile }))) {
                return new Response(
                    JSON.stringify({ error: "This account has opted out of starter packs" }),
                    { status: 403, headers: { "Content-Type": "application/json" } }
                );
            }

            if (!profile.isActive) {
                return new Response(
                    JSON.stringify({ error: "Account is not discoverable" }),
                    { status: 400, headers: { "Content-Type": "application/json" } }
                );
            }

            // Add to pack
            await prisma.starterPackAccount.create({
                data: {
                    starterPackId: target.id,
                    linkedProfileId,
                    createdById: user.id,
                },
            });
            inStarterPack = true;
        }

        // Update numAccounts atomically instead of count-then-write,
        // so concurrent toggles can't clobber the counter with a stale value.
        // Live packs are never edited in place: `target` is their revision.
        const updatedPack = await prisma.starterPack.update({
            where: { id: target.id },
            data: {
                numAccounts: { increment: change },
                // Account changes affect the generated cover image.
                ...(target.splashImageCustom ? {} : { splashImageNeedsUpdate: true }),
            },
        });

        return new Response(
            JSON.stringify({ inStarterPack, numAccounts: updatedPack.numAccounts }),
            { status: 200, headers: { "Content-Type": "application/json" } }
        );
    } catch (error) {
        console.error("Error toggling account in starter pack:", error);
        return new Response(
            JSON.stringify({ error: "Internal server error" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
};
