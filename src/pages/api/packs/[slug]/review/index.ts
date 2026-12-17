export const prerender = false;

import type { APIRoute } from "astro";
import { prisma } from "../../../../../lib/prisma";
import { requireUser } from "../../../../../lib/api-helpers";
import { getOwnerView } from "../../../../../lib/packs/revisions";
import { buildHandle, normalizeHandle } from "../../../../../lib/social/handles";

export const GET: APIRoute = async ({ url, locals }) => {
    const { user, error: authError } = requireUser(locals);
    if (authError || !user) return authError!;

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
                JSON.stringify({ error: "You can only review your own starter packs" }),
                { status: 403, headers: { "Content-Type": "application/json" } }
            );
        }

        // Review the pending revision of a live pack when one exists.
        const view = await getOwnerView(pack);

        const page = parseInt(url.searchParams.get("page") || "1");
        const limit = 50;
        const skip = (page - 1) * limit;

        const [accounts, totalCount] = await Promise.all([
            prisma.starterPackAccount.findMany({
                where: { starterPackId: view.id },
                skip,
                take: limit,
                include: {
                    linkedProfile: {
                        select: {
                            id: true,
                            username: true,
                            acct: true,
                            displayName: true,
                            avatarUrl: true,
                            profileUrl: true,
                            followersCount: true,
                            isActive: true,
                            platform: true,
                            instanceDomain: true,
                            bio: true,
                        },
                    },
                },
                orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            }),
            prisma.starterPackAccount.count({
                where: { starterPackId: view.id },
            }),
        ]);

        const discoverableCount = await prisma.starterPackAccount.count({
            where: {
                starterPackId: view.id,
                OR: [{ linkedProfile: { isActive: true } }, { linkedProfileId: null }],
            },
        });

        // Flat rows, as rendered by ReviewPack. Handle-only rows have no
        // linked profile and count as discoverable, like in the count above.
        const results = accounts.map((a) => {
            const profile = a.linkedProfile;
            let handle = "";
            if (profile) handle = `@${buildHandle(profile.acct, profile.instanceDomain)}`;
            else if (a.handle) handle = `@${normalizeHandle(a.handle)}`;
            return {
                id: a.id,
                addedAt: a.createdAt,
                linkedProfileId: a.linkedProfileId,
                avatar: (profile ? profile.avatarUrl : a.avatarUrl) ?? "",
                displayName: (profile ? profile.displayName : a.displayName) || handle.split("@")[1] || "",
                handle,
                followersCount: profile?.followersCount ?? 0,
                discoverable: profile ? profile.isActive : true,
            };
        });

        return new Response(
            JSON.stringify({
                accounts: results,
                publishedAt: view.publishedAt?.toISOString() ?? null,
                status: view.status,
                isRevision: !!view.revisionOfId,
                totalAccounts: totalCount,
                discoverableCount,
                hiddenCount: totalCount - discoverableCount,
                pagination: {
                    page,
                    limit,
                    totalCount,
                    totalPages: Math.ceil(totalCount / limit),
                },
            }),
            { status: 200, headers: { "Content-Type": "application/json" } }
        );
    } catch (error) {
        console.error("Error reviewing starter pack accounts:", error);
        return new Response(
            JSON.stringify({ error: "Internal server error" }),
            { status: 500, headers: { "Content-Type": "application/json" } }
        );
    }
};
